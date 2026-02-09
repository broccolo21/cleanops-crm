import uuid

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.site import Site


async def list_sites_for_client(
    db: AsyncSession,
    client_id: uuid.UUID,
    page: int = 1,
    page_size: int = 100,
):
    query = select(Site).where(
        Site.client_id == client_id,
        Site.is_active == True,
    )

    items = (
        await db.execute(query.order_by(Site.name))
    ).scalars().all()

    return items


async def get_site(db: AsyncSession, site_id: uuid.UUID) -> Site | None:
    return (
        await db.execute(select(Site).where(Site.id == site_id))
    ).scalar_one_or_none()


async def create_site(db: AsyncSession, data: dict) -> Site:
    site = Site(id=uuid.uuid4(), **data)
    db.add(site)
    await db.flush()
    return site


async def update_site(
    db: AsyncSession, site_id: uuid.UUID, data: dict
) -> Site | None:
    site = await get_site(db, site_id)
    if not site:
        return None
    for k, v in data.items():
        if v is not None:
            setattr(site, k, v)
    await db.flush()
    return site


async def soft_delete_site(db: AsyncSession, site_id: uuid.UUID) -> bool:
    site = await get_site(db, site_id)
    if not site:
        return False
    site.is_active = False
    await db.flush()
    return True
