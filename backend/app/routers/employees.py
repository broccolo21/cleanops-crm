import uuid
from datetime import datetime, date

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_role, TokenPayload


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class EmployeeCreateSchema(BaseModel):
    user_id: uuid.UUID
    employee_code: str
    phone: str | None = None
    hire_date: date | None = None
    notes: str | None = None


class EmployeeUpdateSchema(BaseModel):
    employee_code: str | None = None
    phone: str | None = None
    hire_date: date | None = None
    notes: str | None = None
    is_active: bool | None = None


class EmployeeResponseSchema(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    employee_code: str
    phone: str | None = None
    hire_date: date | None = None
    notes: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Router
# ---------------------------------------------------------------------------

router = APIRouter(prefix="/employees", tags=["employees"])

admin_dep = Depends(require_role("admin"))


@router.get("/", response_model=list[EmployeeResponseSchema])
async def list_employees(
    page: int = 1,
    page_size: int = 20,
    search: str | None = None,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.employee_service import list_employees as svc_list

    employees = await svc_list(db, page=page, page_size=page_size, search=search)
    return employees


@router.post("/", response_model=EmployeeResponseSchema, status_code=status.HTTP_201_CREATED)
async def create_employee(
    body: EmployeeCreateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.employee_service import create_employee as svc_create

    employee = await svc_create(db, body.model_dump())
    return employee


@router.get("/{employee_id}", response_model=EmployeeResponseSchema)
async def get_employee(
    employee_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.employee_service import get_employee as svc_get

    employee = await svc_get(db, employee_id)
    if employee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
    return employee


@router.put("/{employee_id}", response_model=EmployeeResponseSchema)
async def update_employee(
    employee_id: uuid.UUID,
    body: EmployeeUpdateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.employee_service import update_employee as svc_update

    employee = await svc_update(db, employee_id, body.model_dump(exclude_unset=True))
    if employee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
    return employee


@router.delete("/{employee_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_employee(
    employee_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.employee_service import soft_delete_employee as svc_delete

    success = await svc_delete(db, employee_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
