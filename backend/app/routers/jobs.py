import uuid
from datetime import datetime, date, time

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_role, TokenPayload


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class JobCreateSchema(BaseModel):
    client_id: uuid.UUID
    site_id: uuid.UUID
    title: str
    description: str | None = None
    recurrence: str = "once"  # once|daily|weekly|biweekly|monthly
    day_of_week: int | None = None  # 0=Monday..6=Sunday
    preferred_time: time | None = None
    start_date: date
    end_date: date | None = None


class JobUpdateSchema(BaseModel):
    client_id: uuid.UUID | None = None
    site_id: uuid.UUID | None = None
    title: str | None = None
    description: str | None = None
    recurrence: str | None = None
    day_of_week: int | None = None
    preferred_time: time | None = None
    start_date: date | None = None
    end_date: date | None = None
    is_active: bool | None = None


class JobResponseSchema(BaseModel):
    id: uuid.UUID
    client_id: uuid.UUID
    site_id: uuid.UUID
    title: str
    description: str | None = None
    recurrence: str
    day_of_week: int | None = None
    preferred_time: time | None = None
    start_date: date
    end_date: date | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Router
# ---------------------------------------------------------------------------

router = APIRouter(prefix="/jobs", tags=["jobs"])

admin_dep = Depends(require_role("admin"))


@router.get("/", response_model=list[JobResponseSchema])
async def list_jobs(
    page: int = 1,
    page_size: int = 20,
    client_id: uuid.UUID | None = None,
    site_id: uuid.UUID | None = None,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.job_service import list_jobs as svc_list

    jobs = await svc_list(
        db, page=page, page_size=page_size, client_id=client_id, site_id=site_id,
    )
    return jobs


@router.post("/", response_model=JobResponseSchema, status_code=status.HTTP_201_CREATED)
async def create_job(
    body: JobCreateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.job_service import create_job as svc_create

    job = await svc_create(db, body.model_dump())
    return job


@router.get("/{job_id}", response_model=JobResponseSchema)
async def get_job(
    job_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.job_service import get_job as svc_get

    job = await svc_get(db, job_id)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return job


@router.put("/{job_id}", response_model=JobResponseSchema)
async def update_job(
    job_id: uuid.UUID,
    body: JobUpdateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.job_service import update_job as svc_update

    job = await svc_update(db, job_id, body.model_dump(exclude_unset=True))
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return job


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_job(
    job_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.job_service import soft_delete_job as svc_delete

    success = await svc_delete(db, job_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
