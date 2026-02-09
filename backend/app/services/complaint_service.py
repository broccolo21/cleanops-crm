import uuid
from datetime import datetime, date, timedelta

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.complaint import Complaint
from app.models.visit import Visit


async def validate_complaint_window(visit: Visit) -> None:
    from fastapi import HTTPException, status as http_status

    if visit.completed_at is None:
        raise HTTPException(
            status_code=http_status.HTTP_400_BAD_REQUEST,
            detail="Visit has not been completed yet",
        )

    now = datetime.utcnow()
    completed = visit.completed_at
    if completed.tzinfo is not None:
        completed = completed.replace(tzinfo=None)

    if now - completed > timedelta(hours=24):
        raise HTTPException(
            status_code=http_status.HTTP_400_BAD_REQUEST,
            detail="Complaint window expired: visit was completed more than 24 hours ago",
        )


async def list_complaints(
    db: AsyncSession,
    page: int = 1,
    page_size: int = 20,
    status: str | None = None,
    client_id: uuid.UUID | None = None,
):
    query = select(Complaint).options(
        selectinload(Complaint.visit),
        selectinload(Complaint.client),
        selectinload(Complaint.media),
    )

    if status is not None:
        query = query.where(Complaint.status == status)
    if client_id is not None:
        query = query.where(Complaint.client_id == client_id)

    # Count query with matching filters
    count_base = select(Complaint.id)
    if status is not None:
        count_base = count_base.where(Complaint.status == status)
    if client_id is not None:
        count_base = count_base.where(Complaint.client_id == client_id)

    total = (
        await db.execute(select(func.count()).select_from(count_base.subquery()))
    ).scalar() or 0

    items = (
        await db.execute(
            query.order_by(Complaint.created_at.desc())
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


async def list_complaints_for_client(
    db: AsyncSession,
    client_id: uuid.UUID,
    page: int = 1,
    page_size: int = 20,
):
    return await list_complaints(db, page=page, page_size=page_size, client_id=client_id)


async def get_complaint(
    db: AsyncSession, complaint_id: uuid.UUID
) -> Complaint | None:
    return (
        await db.execute(
            select(Complaint)
            .where(Complaint.id == complaint_id)
            .options(
                selectinload(Complaint.visit),
                selectinload(Complaint.client),
                selectinload(Complaint.media),
            )
        )
    ).scalar_one_or_none()


async def create_complaint(db: AsyncSession, data: dict) -> Complaint:
    """Create a complaint, enforcing the 24-hour window rule.

    The visit referenced by ``data["visit_id"]`` must have a ``completed_at``
    timestamp within the last 24 hours; otherwise a ``ValueError`` is raised.
    """
    visit_id = data.get("visit_id")
    if visit_id is not None:
        visit = (
            await db.execute(select(Visit).where(Visit.id == visit_id))
        ).scalar_one_or_none()

        if visit is None:
            raise ValueError("Visit not found")

        if visit.completed_at is None:
            raise ValueError("Visit has not been completed yet")

        now = datetime.utcnow()
        # Strip timezone info for comparison if completed_at is offset-aware
        completed = visit.completed_at
        if completed.tzinfo is not None:
            completed = completed.replace(tzinfo=None)

        if now - completed > timedelta(hours=24):
            raise ValueError(
                "Complaint window expired: visit was completed more than 24 hours ago"
            )

    complaint = Complaint(id=uuid.uuid4(), **data)
    db.add(complaint)
    await db.flush()
    return complaint


async def update_complaint(
    db: AsyncSession, complaint_id: uuid.UUID, data: dict
) -> Complaint | None:
    """Update a complaint (admin operations).

    Accepted fields typically include ``status``, ``admin_notes``, and
    ``follow_up_date``.  When the status is set to ``"resolved"``, the
    ``resolved_at`` timestamp is automatically populated.
    """
    complaint = await get_complaint(db, complaint_id)
    if not complaint:
        return None

    for k, v in data.items():
        if v is not None:
            setattr(complaint, k, v)

    # Auto-set resolved_at when status transitions to resolved
    if data.get("status") == "resolved" and complaint.resolved_at is None:
        complaint.resolved_at = datetime.utcnow()

    await db.flush()
    return complaint
