import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_role, TokenPayload


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class ClientCreateSchema(BaseModel):
    company_name: str
    vat_number: str | None = None
    address: str
    city: str
    postal_code: str
    phone: str | None = None
    email: str
    notes: str | None = None
    user_id: uuid.UUID | None = None


class ClientUpdateSchema(BaseModel):
    company_name: str | None = None
    vat_number: str | None = None
    address: str | None = None
    city: str | None = None
    postal_code: str | None = None
    phone: str | None = None
    email: str | None = None
    notes: str | None = None
    user_id: uuid.UUID | None = None
    is_active: bool | None = None


class ClientResponseSchema(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID | None = None
    company_name: str
    vat_number: str | None = None
    address: str
    city: str
    postal_code: str
    phone: str | None = None
    email: str
    notes: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Router
# ---------------------------------------------------------------------------

router = APIRouter(prefix="/clients", tags=["clients"])

admin_dep = Depends(require_role("admin"))


@router.get("/", response_model=list[ClientResponseSchema])
async def list_clients(
    page: int = 1,
    page_size: int = 20,
    search: str | None = None,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.client_service import list_clients as svc_list

    clients = await svc_list(db, page=page, page_size=page_size, search=search)
    return clients


@router.post("/", response_model=ClientResponseSchema, status_code=status.HTTP_201_CREATED)
async def create_client(
    body: ClientCreateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.client_service import create_client as svc_create

    client = await svc_create(db, body.model_dump())
    return client


@router.get("/{client_id}", response_model=ClientResponseSchema)
async def get_client(
    client_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.client_service import get_client as svc_get

    client = await svc_get(db, client_id)
    if client is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")
    return client


@router.put("/{client_id}", response_model=ClientResponseSchema)
async def update_client(
    client_id: uuid.UUID,
    body: ClientUpdateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.client_service import update_client as svc_update

    client = await svc_update(db, client_id, body.model_dump(exclude_unset=True))
    if client is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")
    return client


@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_client(
    client_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.client_service import soft_delete_client as svc_delete

    success = await svc_delete(db, client_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")
