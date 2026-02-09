import uuid
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user, TokenPayload
from app.models.user import User

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/sync")
async def sync_user(
    token: TokenPayload = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.keycloak_id == token.sub))
    user = result.scalar_one_or_none()

    if user is None:
        user = User(
            id=uuid.uuid4(),
            keycloak_id=token.sub,
            email=token.email,
            first_name=token.first_name,
            last_name=token.last_name,
            role=token.role,
        )
        db.add(user)
    else:
        user.email = token.email
        user.first_name = token.first_name
        user.last_name = token.last_name
        user.role = token.role

    await db.flush()

    return {
        "id": str(user.id),
        "keycloak_id": user.keycloak_id,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "role": user.role,
    }
