"""Tests for RBAC dependency logic."""
import pytest
from unittest.mock import AsyncMock, MagicMock

from app.dependencies import TokenPayload, require_role


def _make_payload(role: str) -> dict:
    return {
        "sub": "test-keycloak-id",
        "email": f"{role}@test.com",
        "given_name": "Test",
        "family_name": "User",
        "realm_access": {"roles": [role, "default-roles-cleanops"]},
    }


def test_token_payload_admin_role():
    tp = TokenPayload(_make_payload("admin"))
    assert tp.role == "admin"
    assert tp.email == "admin@test.com"


def test_token_payload_employee_role():
    tp = TokenPayload(_make_payload("employee"))
    assert tp.role == "employee"


def test_token_payload_client_role():
    tp = TokenPayload(_make_payload("client"))
    assert tp.role == "client"


def test_token_payload_no_role_defaults_to_client():
    payload = {
        "sub": "test",
        "email": "test@test.com",
        "realm_access": {"roles": ["default-roles-cleanops"]},
    }
    tp = TokenPayload(payload)
    assert tp.role == "client"


@pytest.mark.asyncio
async def test_require_role_allows_matching():
    checker = require_role("admin")
    user = TokenPayload(_make_payload("admin"))
    result = await checker(user=user)
    assert result.role == "admin"


@pytest.mark.asyncio
async def test_require_role_denies_mismatch():
    from fastapi import HTTPException

    checker = require_role("admin")
    user = TokenPayload(_make_payload("client"))
    with pytest.raises(HTTPException) as exc_info:
        await checker(user=user)
    assert exc_info.value.status_code == 403


@pytest.mark.asyncio
async def test_require_role_multiple_roles():
    checker = require_role("admin", "employee")
    user = TokenPayload(_make_payload("employee"))
    result = await checker(user=user)
    assert result.role == "employee"
