import uuid
from datetime import datetime, date

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_role, get_current_user, TokenPayload
from app.config import settings


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class ComplaintResponseSchema(BaseModel):
    id: uuid.UUID
    visit_id: uuid.UUID
    client_id: uuid.UUID
    status: str
    reason: str
    admin_notes: str | None = None
    follow_up_date: date | None = None
    resolved_at: datetime | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ComplaintUpdateSchema(BaseModel):
    status: str | None = None  # open|in_progress|resolved
    admin_notes: str | None = None
    follow_up_date: date | None = None


# ---------------------------------------------------------------------------
# Router
# ---------------------------------------------------------------------------

router = APIRouter(tags=["complaints"])

admin_dep = Depends(require_role("admin"))
client_dep = Depends(require_role("client"))


# ===== Client endpoints ====================================================

@router.post(
    "/visits/{visit_id}/complaints",
    response_model=ComplaintResponseSchema,
    status_code=status.HTTP_201_CREATED,
)
async def create_complaint(
    visit_id: uuid.UUID,
    reason: str = Form(...),
    images: list[UploadFile] = File(default=[]),
    current_user: TokenPayload = client_dep,
    db: AsyncSession = Depends(get_db),
):
    """
    Create a complaint for a visit. Client only.
    Accepts multipart form with 'reason' text and up to 2 images.
    Validates that the complaint is filed within 24 hours of visit completion.
    """
    if len(images) > 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Maximum 2 images allowed",
        )

    from app.services.complaint_service import (
        create_complaint as svc_create,
        validate_complaint_window,
    )
    from app.services.visit_service import get_visit
    from app.services.storage_service import upload_file

    visit = await get_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")

    # Validate 24-hour window
    await validate_complaint_window(visit)

    # Resolve client_id from keycloak_id
    from app.services.client_service import get_client_by_keycloak_id

    client = await get_client_by_keycloak_id(db, keycloak_id=current_user.sub)
    if client is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Client profile not found")

    # Create the complaint record
    complaint = await svc_create(
        db,
        {
            "visit_id": visit_id,
            "client_id": client.id,
            "reason": reason,
        },
    )

    # Upload images and create ComplaintMedia records
    from app.models.complaint_media import ComplaintMedia

    for seq, upload in enumerate(images, start=1):
        content = await upload.read()
        storage_key = f"complaints/{complaint.id}/{seq}_{upload.filename}"
        await upload_file(
            bucket=settings.MINIO_BUCKET,
            key=storage_key,
            data=content,
            content_type=upload.content_type or "image/jpeg",
        )
        media = ComplaintMedia(
            complaint_id=complaint.id,
            sequence=seq,
            storage_key=storage_key,
            original_filename=upload.filename or f"complaint_{seq}.jpg",
            content_type=upload.content_type or "image/jpeg",
            file_size=len(content),
        )
        db.add(media)

    await db.flush()

    # Send notification email to admin
    from app.services.email_service import send_complaint_notification

    try:
        await send_complaint_notification(complaint, db)
    except Exception:
        pass  # Non-blocking; notification failure should not fail the request

    return complaint


@router.get("/client/complaints", response_model=list[ComplaintResponseSchema])
async def list_client_complaints(
    page: int = 1,
    page_size: int = 20,
    current_user: TokenPayload = client_dep,
    db: AsyncSession = Depends(get_db),
):
    """List complaints for the authenticated client."""
    from app.services.complaint_service import list_complaints_for_client as svc_list
    from app.services.client_service import get_client_by_keycloak_id

    client = await get_client_by_keycloak_id(db, keycloak_id=current_user.sub)
    if client is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Client profile not found")

    complaints = await svc_list(db, client_id=client.id, page=page, page_size=page_size)
    return complaints


# ===== Admin endpoints =====================================================

@router.get("/complaints", response_model=list[ComplaintResponseSchema])
async def list_complaints(
    page: int = 1,
    page_size: int = 20,
    status_filter: str | None = None,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    """List all complaints. Admin only."""
    from app.services.complaint_service import list_complaints as svc_list

    complaints = await svc_list(db, page=page, page_size=page_size, status=status_filter)
    return complaints


@router.get("/complaints/{complaint_id}", response_model=ComplaintResponseSchema)
async def get_complaint(
    complaint_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    """Get a single complaint. Admin only."""
    from app.services.complaint_service import get_complaint as svc_get

    complaint = await svc_get(db, complaint_id)
    if complaint is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")
    return complaint


@router.put("/complaints/{complaint_id}", response_model=ComplaintResponseSchema)
async def update_complaint(
    complaint_id: uuid.UUID,
    body: ComplaintUpdateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    """Update complaint status/notes. Admin only."""
    from app.services.complaint_service import update_complaint as svc_update

    complaint = await svc_update(db, complaint_id, body.model_dump(exclude_unset=True))
    if complaint is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")
    return complaint
