import uuid

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.job import Job


async def list_jobs(
    db: AsyncSession,
    page: int = 1,
    page_size: int = 20,
    client_id: uuid.UUID | None = None,
    site_id: uuid.UUID | None = None,
):
    query = select(Job).where(Job.is_active == True).options(
        selectinload(Job.client),
        selectinload(Job.site),
    )

    if client_id is not None:
        query = query.where(Job.client_id == client_id)
    if site_id is not None:
        query = query.where(Job.site_id == site_id)

    count_q = select(func.count()).select_from(
        select(Job.id).where(Job.is_active == True)
        .where(True if client_id is None else Job.client_id == client_id)
        .where(True if site_id is None else Job.site_id == site_id)
        .subquery()
    )
    total = (await db.execute(count_q)).scalar() or 0

    items = (
        await db.execute(
            query.order_by(Job.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    ).scalars().all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


async def get_job(db: AsyncSession, job_id: uuid.UUID) -> Job | None:
    return (
        await db.execute(
            select(Job)
            .where(Job.id == job_id)
            .options(
                selectinload(Job.client),
                selectinload(Job.site),
            )
        )
    ).scalar_one_or_none()


async def create_job(db: AsyncSession, data: dict) -> Job:
    job = Job(id=uuid.uuid4(), **data)
    db.add(job)
    await db.flush()
    return job


async def update_job(
    db: AsyncSession, job_id: uuid.UUID, data: dict
) -> Job | None:
    job = await get_job(db, job_id)
    if not job:
        return None
    for k, v in data.items():
        if v is not None:
            setattr(job, k, v)
    await db.flush()
    return job


async def soft_delete_job(db: AsyncSession, job_id: uuid.UUID) -> bool:
    job = await get_job(db, job_id)
    if not job:
        return False
    job.is_active = False
    await db.flush()
    return True
