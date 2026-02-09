import uuid

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.client import Client
from app.models.user import User


async def list_clients(
    db: AsyncSession,
    page: int = 1,
    page_size: int = 20,
    search: str | None = None,
):
    query = select(Client).where(Client.is_active == True)
    if search:
        query = query.where(Client.company_name.ilike(f"%{search}%"))

    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    items = (
        await db.execute(
            query.order_by(Client.company_name)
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


async def get_client(db: AsyncSession, client_id: uuid.UUID) -> Client | None:
    return (
        await db.execute(select(Client).where(Client.id == client_id))
    ).scalar_one_or_none()


async def get_client_by_keycloak_id(db: AsyncSession, keycloak_id: str) -> Client | None:
    result = await db.execute(
        select(Client)
        .join(User, Client.user_id == User.id)
        .where(User.keycloak_id == keycloak_id)
    )
    return result.scalar_one_or_none()


async def create_client(db: AsyncSession, data: dict) -> Client:
    client = Client(id=uuid.uuid4(), **data)
    db.add(client)
    await db.flush()
    return client


async def update_client(
    db: AsyncSession, client_id: uuid.UUID, data: dict
) -> Client | None:
    client = await get_client(db, client_id)
    if not client:
        return None
    for k, v in data.items():
        if v is not None:
            setattr(client, k, v)
    await db.flush()
    return client


async def soft_delete_client(db: AsyncSession, client_id: uuid.UUID) -> bool:
    client = await get_client(db, client_id)
    if not client:
        return False
    client.is_active = False
    await db.flush()
    return True
