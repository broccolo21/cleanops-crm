import uuid
from datetime import datetime, date, time

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_role, get_current_user, TokenPayload


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class VisitCreateSchema(BaseModel):
    employee_id: uuid.UUID
    scheduled_date: date
    scheduled_time: time | None = None
    notes: str | None = None


class VisitUpdateSchema(BaseModel):
    employee_id: uuid.UUID | None = None
    scheduled_date: date | None = None
    scheduled_time: time | None = None
    status: str | None = None
    notes: str | None = None


class VisitResponseSchema(BaseModel):
    id: uuid.UUID
    job_id: uuid.UUID
    employee_id: uuid.UUID
    scheduled_date: date
    scheduled_time: time | None = None
    status: str
    started_at: datetime | None = None
    completed_at: datetime | None = None
    signature_storage_key: str | None = None
    client_absent: bool
    client_absent_reason: str | None = None
    pdf_storage_key: str | None = None
    zip_storage_key: str | None = None
    notes: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PaginatedVisitResponse(BaseModel):
    items: list[VisitResponseSchema]
    total: int
    page: int
    page_size: int
    pages: int


class AbsentSchema(BaseModel):
    reason: str


# ---------------------------------------------------------------------------
# Router
# ---------------------------------------------------------------------------

router = APIRouter(tags=["visits"])

admin_dep = Depends(require_role("admin"))
employee_dep = Depends(require_role("employee"))
client_dep = Depends(require_role("client"))


# ===== Admin endpoints =====================================================

@router.get("/visits", response_model=PaginatedVisitResponse)
async def list_visits(
    page: int = 1,
    page_size: int = 20,
    employee_id: uuid.UUID | None = None,
    status_filter: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.visit_service import list_visits as svc_list

    visits = await svc_list(
        db,
        page=page,
        page_size=page_size,
        employee_id=employee_id,
        status=status_filter,
        date_from=date_from,
        date_to=date_to,
    )
    return visits


@router.post(
    "/jobs/{job_id}/visits",
    response_model=VisitResponseSchema,
    status_code=status.HTTP_201_CREATED,
)
async def create_visit(
    job_id: uuid.UUID,
    body: VisitCreateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.visit_service import create_visit as svc_create

    data = body.model_dump()
    data["job_id"] = job_id
    visit = await svc_create(db, data)
    return visit


@router.get("/visits/{visit_id}", response_model=VisitResponseSchema)
async def get_visit(
    visit_id: uuid.UUID,
    current_user: TokenPayload = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single visit. Accessible by admin, the assigned employee, or the client."""
    from app.services.visit_service import get_visit as svc_get
    from app.services.visit_service import check_visit_access

    visit = await svc_get(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")

    has_access = await check_visit_access(db, visit, current_user)
    if not has_access:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")

    return visit


@router.put("/visits/{visit_id}", response_model=VisitResponseSchema)
async def update_visit(
    visit_id: uuid.UUID,
    body: VisitUpdateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.visit_service import update_visit as svc_update

    visit = await svc_update(db, visit_id, body.model_dump(exclude_unset=True))
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")
    return visit


@router.delete("/visits/{visit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_visit(
    visit_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.visit_service import cancel_visit as svc_cancel

    success = await svc_cancel(db, visit_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")


# ===== Employee endpoints ==================================================

@router.get("/employee/visits/today", response_model=list[VisitResponseSchema])
async def employee_today_visits(
    current_user: TokenPayload = employee_dep,
    db: AsyncSession = Depends(get_db),
):
    """Return today's visits for the authenticated employee (looked up by keycloak_id)."""
    from app.services.visit_service import get_employee_today_visits as svc_today

    visits = await svc_today(db, keycloak_id=current_user.sub)
    return visits


@router.post("/visits/{visit_id}/start", response_model=VisitResponseSchema)
async def start_visit(
    visit_id: uuid.UUID,
    current_user: TokenPayload = employee_dep,
    db: AsyncSession = Depends(get_db),
):
    """Start a visit. The employee must be the assigned employee."""
    from app.services.visit_service import start_visit as svc_start

    visit = await svc_start(db, visit_id, keycloak_id=current_user.sub)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")
    return visit


@router.post("/visits/{visit_id}/complete", response_model=VisitResponseSchema)
async def complete_visit(
    visit_id: uuid.UUID,
    current_user: TokenPayload = employee_dep,
    db: AsyncSession = Depends(get_db),
):
    """Complete a visit. Triggers PDF/ZIP evidence generation."""
    from app.services.visit_service import complete_visit as svc_complete

    visit = await svc_complete(db, visit_id, keycloak_id=current_user.sub)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")
    return visit


@router.post("/visits/{visit_id}/absent", response_model=VisitResponseSchema)
async def mark_client_absent(
    visit_id: uuid.UUID,
    body: AbsentSchema,
    current_user: TokenPayload = employee_dep,
    db: AsyncSession = Depends(get_db),
):
    """Mark client as absent for the visit."""
    from app.services.visit_service import mark_absent as svc_absent

    visit = await svc_absent(db, visit_id, reason=body.reason, keycloak_id=current_user.sub)
    if visit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visit not found")
    return visit


# ===== Client endpoints ====================================================

@router.get("/client/visits", response_model=list[VisitResponseSchema])
async def client_visits(
    page: int = 1,
    page_size: int = 20,
    current_user: TokenPayload = client_dep,
    db: AsyncSession = Depends(get_db),
):
    """Return visits for all sites belonging to the authenticated client."""
    from app.services.visit_service import get_client_visits as svc_client_visits

    visits = await svc_client_visits(
        db, keycloak_id=current_user.sub, page=page, page_size=page_size,
    )
    return visits
