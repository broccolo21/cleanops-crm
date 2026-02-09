import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, ExpiredSignatureError
from jose.exceptions import JOSEError
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db

bearer_scheme = HTTPBearer()

_jwks_cache: dict | None = None


async def _get_jwks() -> dict:
    global _jwks_cache
    if _jwks_cache is None:
        async with httpx.AsyncClient() as client:
            resp = await client.get(settings.keycloak_jwks_url)
            resp.raise_for_status()
            _jwks_cache = resp.json()
    return _jwks_cache


def _find_key(jwks: dict, kid: str) -> dict | None:
    for key in jwks.get("keys", []):
        if key.get("kid") == kid:
            return key
    return None


async def get_token_payload(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> dict:
    token = credentials.credentials
    try:
        unverified = jwt.get_unverified_header(token)
    except JOSEError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token header")

    jwks = await _get_jwks()
    key = _find_key(jwks, unverified.get("kid", ""))
    if key is None:
        global _jwks_cache
        _jwks_cache = None
        jwks = await _get_jwks()
        key = _find_key(jwks, unverified.get("kid", ""))
        if key is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unknown signing key")

    try:
        payload = jwt.decode(
            token,
            key,
            algorithms=["RS256"],
            audience=settings.KEYCLOAK_FRONTEND_CLIENT_ID,
            issuer=settings.keycloak_issuer,
            options={"verify_aud": True},
        )
    except ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except JOSEError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=f"Token validation failed: {e}")

    return payload


def _extract_roles(payload: dict) -> list[str]:
    realm_access = payload.get("realm_access", {})
    return realm_access.get("roles", [])


class TokenPayload:
    def __init__(self, payload: dict):
        self.sub: str = payload.get("sub", "")
        self.email: str = payload.get("email", "")
        self.first_name: str = payload.get("given_name", "")
        self.last_name: str = payload.get("family_name", "")
        self.roles: list[str] = _extract_roles(payload)
        self.raw = payload

    @property
    def role(self) -> str:
        for r in ("admin", "employee", "client"):
            if r in self.roles:
                return r
        return "client"


async def get_current_user(payload: dict = Depends(get_token_payload)) -> TokenPayload:
    return TokenPayload(payload)


def require_role(*allowed_roles: str):
    async def role_checker(user: TokenPayload = Depends(get_current_user)) -> TokenPayload:
        if user.role not in allowed_roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return user
    return role_checker
