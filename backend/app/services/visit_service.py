import uuid
from datetime import datetime, date

from fastapi import HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.visit import Visit
from app.models.job import Job
from app.models.employee import Employee
from app.models.user import User
from app.models.client import Client


async def list_visits(
    db: AsyncSession,
    page: int = 1,
    page_size: int = 20,
    employee_id: uuid.UUID | None = None,
    status: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
):
    query = select(Visit).options(
        selectinload(Visit.job),
        selectinload(Visit.employee),
        selectinload(Visit.evidence_media),
    )

    if employee_id is not None:
        query = query.where(Visit.employee_id == employee_id)
    if status is not None:
        query = query.where(Visit.status == status)
    if date_from is not None:
        query = query.where(Visit.scheduled_date >= date_from)
    if date_to is not None:
        query = query.where(Visit.scheduled_date <= date_to)

    count_base = select(Visit.id)
    if employee_id is not None:
        count_base = count_base.where(Visit.employee_id == employee_id)
    if status is not None:
        count_base = count_base.where(Visit.status == status)
    if date_from is not None:
        count_base = count_base.where(Visit.scheduled_date >= date_from)
    if date_to is not None:
        count_base = count_base.where(Visit.scheduled_date <= date_to)

    total = (
        await db.execute(select(func.count()).select_from(count_base.subquery()))
    ).scalar() or 0

    items = (
        await db.execute(
            query.order_by(Visit.scheduled_date.desc(), Visit.scheduled_time.asc())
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


async def get_visit(db: AsyncSession, visit_id: uuid.UUID) -> Visit | None:
    return (
        await db.execute(
            select(Visit)
            .where(Visit.id == visit_id)
            .options(
                selectinload(Visit.job),
                selectinload(Visit.employee),
                selectinload(Visit.evidence_media),
            )
        )
    ).scalar_one_or_none()


async def create_visit(db: AsyncSession, data: dict) -> Visit:
    visit = Visit(id=uuid.uuid4(), **data)
    db.add(visit)
    await db.flush()
    return visit


async def update_visit(
    db: AsyncSession, visit_id: uuid.UUID, data: dict
) -> Visit | None:
    visit = await get_visit(db, visit_id)
    if not visit:
        return None
    for k, v in data.items():
        if v is not None:
            setattr(visit, k, v)
    await db.flush()
    return visit


async def cancel_visit(db: AsyncSession, visit_id: uuid.UUID) -> bool:
    visit = await get_visit(db, visit_id)
    if not visit:
        return False
    visit.status = "cancelled"
    await db.flush()
    return True


async def _resolve_employee_by_keycloak(db: AsyncSession, keycloak_id: str) -> Employee | None:
    result = await db.execute(
        select(Employee)
        .join(User, Employee.user_id == User.id)
        .where(User.keycloak_id == keycloak_id)
    )
    return result.scalar_one_or_none()


async def verify_employee_assigned(db: AsyncSession, visit: Visit, keycloak_id: str) -> None:
    employee = await _resolve_employee_by_keycloak(db, keycloak_id)
    if employee is None or visit.employee_id != employee.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to this visit",
        )


async def check_visit_access(db: AsyncSession, visit: Visit, user) -> bool:
    if user.role == "admin":
        return True
    if user.role == "employee":
        emp = await _resolve_employee_by_keycloak(db, user.sub)
        return emp is not None and visit.employee_id == emp.id
    if user.role == "client":
        # Check if the visit's job belongs to this client
        job = visit.job
        if job:
            client = await db.execute(
                select(Client)
                .join(User, Client.user_id == User.id)
                .where(User.keycloak_id == user.sub)
            )
            c = client.scalar_one_or_none()
            return c is not None and job.client_id == c.id
    return False


async def get_employee_today_visits(db: AsyncSession, keycloak_id: str) -> list[Visit]:
    employee = await _resolve_employee_by_keycloak(db, keycloak_id)
    if not employee:
        return []

    today = date.today()
    result = await db.execute(
        select(Visit)
        .where(
            Visit.employee_id == employee.id,
            Visit.scheduled_date == today,
        )
        .options(
            selectinload(Visit.job).selectinload(Job.site),
            selectinload(Visit.evidence_media),
        )
        .order_by(Visit.scheduled_time.asc())
    )
    return list(result.scalars().all())


async def get_client_visits(
    db: AsyncSession, keycloak_id: str, page: int = 1, page_size: int = 50
) -> list[Visit]:
    client_result = await db.execute(
        select(Client)
        .join(User, Client.user_id == User.id)
        .where(User.keycloak_id == keycloak_id)
    )
    client = client_result.scalar_one_or_none()
    if not client:
        return []

    result = await db.execute(
        select(Visit)
        .join(Job, Visit.job_id == Job.id)
        .where(Job.client_id == client.id)
        .options(
            selectinload(Visit.job).selectinload(Job.site),
            selectinload(Visit.employee),
            selectinload(Visit.evidence_media),
        )
        .order_by(Visit.scheduled_date.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list(result.scalars().all())


async def start_visit(db: AsyncSession, visit_id: uuid.UUID, keycloak_id: str) -> Visit | None:
    visit = await get_visit(db, visit_id)
    if not visit:
        return None
    await verify_employee_assigned(db, visit, keycloak_id)
    visit.status = "in_progress"
    visit.started_at = datetime.utcnow()
    await db.flush()
    return visit


async def complete_visit(db: AsyncSession, visit_id: uuid.UUID, keycloak_id: str) -> Visit | None:
    visit = await get_visit(db, visit_id)
    if not visit:
        return None
    await verify_employee_assigned(db, visit, keycloak_id)
    visit.status = "completed"
    visit.completed_at = datetime.utcnow()
    await db.flush()

    # Generate evidence PDF and ZIP
    try:
        from app.services.evidence_service import generate_evidence_pdf, generate_evidence_zip
        from app.services.storage_service import upload_file

        pdf_bytes = await generate_evidence_pdf(visit_id, db)
        pdf_key = f"visits/{visit_id}/evidence-pack.pdf"
        upload_file(pdf_key, pdf_bytes, "application/pdf")
        visit.pdf_storage_key = pdf_key

        zip_bytes = await generate_evidence_zip(visit_id, db)
        zip_key = f"visits/{visit_id}/evidence-pack.zip"
        upload_file(zip_key, zip_bytes, "application/zip")
        visit.zip_storage_key = zip_key

        await db.flush()
    except Exception:
        pass  # Evidence generation failure should not block visit completion

    return visit


async def mark_absent(
    db: AsyncSession, visit_id: uuid.UUID, reason: str, keycloak_id: str
) -> Visit | None:
    visit = await get_visit(db, visit_id)
    if not visit:
        return None
    await verify_employee_assigned(db, visit, keycloak_id)
    visit.client_absent = True
    visit.client_absent_reason = reason
    await db.flush()
    return visit
