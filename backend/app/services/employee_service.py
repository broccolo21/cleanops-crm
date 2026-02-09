import uuid

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.employee import Employee


async def list_employees(
    db: AsyncSession,
    page: int = 1,
    page_size: int = 20,
    search: str | None = None,
):
    query = select(Employee).where(Employee.is_active == True).options(
        selectinload(Employee.user)
    )
    if search:
        query = query.where(Employee.employee_code.ilike(f"%{search}%"))

    count_q = select(func.count()).select_from(
        select(Employee).where(Employee.is_active == True).subquery()
    )
    total = (await db.execute(count_q)).scalar() or 0

    items = (
        await db.execute(
            query.order_by(Employee.employee_code)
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


async def get_employee(db: AsyncSession, employee_id: uuid.UUID) -> Employee | None:
    return (
        await db.execute(
            select(Employee)
            .where(Employee.id == employee_id)
            .options(selectinload(Employee.user))
        )
    ).scalar_one_or_none()


async def get_employee_by_user_id(
    db: AsyncSession, user_id: uuid.UUID
) -> Employee | None:
    return (
        await db.execute(
            select(Employee)
            .where(Employee.user_id == user_id)
            .options(selectinload(Employee.user))
        )
    ).scalar_one_or_none()


async def create_employee(db: AsyncSession, data: dict) -> Employee:
    employee = Employee(id=uuid.uuid4(), **data)
    db.add(employee)
    await db.flush()
    return employee


async def update_employee(
    db: AsyncSession, employee_id: uuid.UUID, data: dict
) -> Employee | None:
    employee = await get_employee(db, employee_id)
    if not employee:
        return None
    for k, v in data.items():
        if v is not None:
            setattr(employee, k, v)
    await db.flush()
    return employee


async def soft_delete_employee(db: AsyncSession, employee_id: uuid.UUID) -> bool:
    employee = await get_employee(db, employee_id)
    if not employee:
        return False
    employee.is_active = False
    await db.flush()
    return True
