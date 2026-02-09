import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_role, TokenPayload


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class SiteCreateSchema(BaseModel):
    name: str
    address: str
    city: str
    postal_code: str
    contact_name: str | None = None
    contact_phone: str | None = None
    notes: str | None = None


class SiteUpdateSchema(BaseModel):
    name: str | None = None
    address: str | None = None
    city: str | None = None
    postal_code: str | None = None
    contact_name: str | None = None
    contact_phone: str | None = None
    notes: str | None = None
    is_active: bool | None = None


class SiteResponseSchema(BaseModel):
    id: uuid.UUID
    client_id: uuid.UUID
    name: str
    address: str
    city: str
    postal_code: str
    contact_name: str | None = None
    contact_phone: str | None = None
    notes: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Router
# ---------------------------------------------------------------------------

router = APIRouter(tags=["sites"])

admin_dep = Depends(require_role("admin"))


# --- Nested under /clients/{client_id}/sites ---

@router.get("/clients/{client_id}/sites", response_model=list[SiteResponseSchema])
async def list_sites_for_client(
    client_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.site_service import list_sites_for_client as svc_list

    sites = await svc_list(db, client_id)
    return sites


@router.post(
    "/clients/{client_id}/sites",
    response_model=SiteResponseSchema,
    status_code=status.HTTP_201_CREATED,
)
async def create_site(
    client_id: uuid.UUID,
    body: SiteCreateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.site_service import create_site as svc_create

    data = body.model_dump()
    data["client_id"] = client_id
    site = await svc_create(db, data)
    return site


# --- Standalone /sites/{site_id} ---

@router.get("/sites/{site_id}", response_model=SiteResponseSchema)
async def get_site(
    site_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.site_service import get_site as svc_get

    site = await svc_get(db, site_id)
    if site is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")
    return site


@router.put("/sites/{site_id}", response_model=SiteResponseSchema)
async def update_site(
    site_id: uuid.UUID,
    body: SiteUpdateSchema,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.site_service import update_site as svc_update

    site = await svc_update(db, site_id, body.model_dump(exclude_unset=True))
    if site is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")
    return site


@router.delete("/sites/{site_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_site(
    site_id: uuid.UUID,
    _current_user: TokenPayload = admin_dep,
    db: AsyncSession = Depends(get_db),
):
    from app.services.site_service import soft_delete_site as svc_delete

    success = await svc_delete(db, site_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")
