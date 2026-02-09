import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_role, get_current_user, TokenPayload
from app.config import settings


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class PresignedUrlResponse(BaseModel):
    url: str


class EvidenceUploadResponse(BaseModel):
    visit_id: uuid.UUID
    phase: str
    files_uploaded: int


class SignatureUploadResponse(BaseModel):
    visit_id: uuid.UUID
    message: str


# ---------------------------------------------------------------------------
# Router
# ---------------------------------------------------------------------------

router = APIRouter(tags=["evidence"])

employee_dep = Depends(require_role("employee"))


# ===== Employee upload endpoints ===========================================

@router.post(
    "/visits/{visit_id}/evidence/before",
    response_model=EvidenceUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_before_evidence(
    visit_id: uuid.UUID,
    files: Annotated[list[UploadFile], File(description="Exactly 2 before images")],
    current_user: TokenPayload = employee_dep,
    db: AsyncSession = Depends(get_db),
):
    """Upload 2 'before' images for a visit. Employee must be assigned."""
    if len(files) != 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Exactly 2 images are required",
        )

    from app.services.visit_service import get_visit, verify_employee_assigned
    from app.services.storage_service import upload_file

    visit = await get_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")

    await verify_employee_assigned(db, visit, keycloak_id=current_user.sub)

    from app.models.evidence_media import EvidenceMedia

    for seq, upload in enumerate(files, start=1):
        content = await upload.read()
        storage_key = f"visits/{visit_id}/before/{seq}_{upload.filename}"
        await upload_file(
            bucket=settings.MINIO_BUCKET,
            key=storage_key,
            data=content,
            content_type=upload.content_type or "image/jpeg",
        )

        media = EvidenceMedia(
            visit_id=visit_id,
            phase="before",
            sequence=seq,
            storage_key=storage_key,
            original_filename=upload.filename or f"before_{seq}.jpg",
            content_type=upload.content_type or "image/jpeg",
            file_size=len(content),
        )
        db.add(media)

    await db.flush()

    return EvidenceUploadResponse(visit_id=visit_id, phase="before", files_uploaded=2)


@router.post(
    "/visits/{visit_id}/evidence/after",
    response_model=EvidenceUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_after_evidence(
    visit_id: uuid.UUID,
    files: Annotated[list[UploadFile], File(description="Exactly 2 after images")],
    current_user: TokenPayload = employee_dep,
    db: AsyncSession = Depends(get_db),
):
    """Upload 2 'after' images for a visit. Employee must be assigned."""
    if len(files) != 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Exactly 2 images are required",
        )

    from app.services.visit_service import get_visit, verify_employee_assigned
    from app.services.storage_service import upload_file

    visit = await get_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")

    await verify_employee_assigned(db, visit, keycloak_id=current_user.sub)

    from app.models.evidence_media import EvidenceMedia

    for seq, upload in enumerate(files, start=1):
        content = await upload.read()
        storage_key = f"visits/{visit_id}/after/{seq}_{upload.filename}"
        await upload_file(
            bucket=settings.MINIO_BUCKET,
            key=storage_key,
            data=content,
            content_type=upload.content_type or "image/jpeg",
        )

        media = EvidenceMedia(
            visit_id=visit_id,
            phase="after",
            sequence=seq,
            storage_key=storage_key,
            original_filename=upload.filename or f"after_{seq}.jpg",
            content_type=upload.content_type or "image/jpeg",
            file_size=len(content),
        )
        db.add(media)

    await db.flush()

    return EvidenceUploadResponse(visit_id=visit_id, phase="after", files_uploaded=2)


@router.post(
    "/visits/{visit_id}/signature",
    response_model=SignatureUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_signature(
    visit_id: uuid.UUID,
    file: Annotated[UploadFile, File(description="Signature PNG file")],
    current_user: TokenPayload = employee_dep,
    db: AsyncSession = Depends(get_db),
):
    """Upload a signature PNG for a visit. Employee must be assigned."""
    from app.services.visit_service import get_visit, verify_employee_assigned
    from app.services.storage_service import upload_file

    visit = await get_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")

    await verify_employee_assigned(db, visit, keycloak_id=current_user.sub)

    content = await file.read()
    storage_key = f"visits/{visit_id}/signature.png"
    await upload_file(
        bucket=settings.MINIO_BUCKET,
        key=storage_key,
        data=content,
        content_type="image/png",
    )

    visit.signature_storage_key = storage_key
    await db.flush()

    return SignatureUploadResponse(visit_id=visit_id, message="Signature uploaded successfully")


# ===== Evidence image URLs ==================================================

@router.get("/visits/{visit_id}/evidence/urls")
async def get_evidence_image_urls(
    visit_id: uuid.UUID,
    current_user: TokenPayload = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get presigned URLs for all evidence media of a visit."""
    if current_user.role not in ("admin", "client"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")

    from app.services.visit_service import get_visit
    from app.services.storage_service import get_presigned_url

    visit = await get_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")

    urls: dict[str, str] = {}
    for media in visit.evidence_media or []:
        url = await get_presigned_url(bucket=settings.MINIO_BUCKET, key=media.storage_key)
        urls[str(media.id)] = url
    return urls


# ===== Admin / Client download endpoints ===================================

@router.get("/visits/{visit_id}/evidence/pdf", response_model=PresignedUrlResponse)
async def get_evidence_pdf_url(
    visit_id: uuid.UUID,
    current_user: TokenPayload = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a presigned URL for the evidence PDF. Accessible by admin or client."""
    if current_user.role not in ("admin", "client"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")

    from app.services.visit_service import get_visit
    from app.services.storage_service import get_presigned_url

    visit = await get_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")

    if not visit.pdf_storage_key:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evidence PDF not yet generated",
        )

    url = await get_presigned_url(bucket=settings.MINIO_BUCKET, key=visit.pdf_storage_key)
    return PresignedUrlResponse(url=url)


@router.get("/visits/{visit_id}/evidence/zip", response_model=PresignedUrlResponse)
async def get_evidence_zip_url(
    visit_id: uuid.UUID,
    current_user: TokenPayload = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a presigned URL for the evidence ZIP. Accessible by admin or client."""
    if current_user.role not in ("admin", "client"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")

    from app.services.visit_service import get_visit
    from app.services.storage_service import get_presigned_url

    visit = await get_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")

    if not visit.zip_storage_key:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evidence ZIP not yet generated",
        )

    url = await get_presigned_url(bucket=settings.MINIO_BUCKET, key=visit.zip_storage_key)
    return PresignedUrlResponse(url=url)
