"""Tests for the 24-hour complaint window validation."""
import pytest
from datetime import datetime, timedelta
from unittest.mock import MagicMock, AsyncMock

from app.services.complaint_service import validate_complaint_window


@pytest.mark.asyncio
async def test_complaint_window_valid():
    """Complaint within 24h should pass."""
    visit = MagicMock()
    visit.completed_at = datetime.utcnow() - timedelta(hours=1)
    # Should not raise
    await validate_complaint_window(visit)


@pytest.mark.asyncio
async def test_complaint_window_expired():
    """Complaint after 24h should raise HTTPException."""
    from fastapi import HTTPException

    visit = MagicMock()
    visit.completed_at = datetime.utcnow() - timedelta(hours=25)

    with pytest.raises(HTTPException) as exc_info:
        await validate_complaint_window(visit)
    assert exc_info.value.status_code == 400
    assert "expired" in str(exc_info.value.detail).lower()


@pytest.mark.asyncio
async def test_complaint_window_not_completed():
    """Complaint on incomplete visit should raise HTTPException."""
    from fastapi import HTTPException

    visit = MagicMock()
    visit.completed_at = None

    with pytest.raises(HTTPException) as exc_info:
        await validate_complaint_window(visit)
    assert exc_info.value.status_code == 400
    assert "not been completed" in str(exc_info.value.detail).lower()


@pytest.mark.asyncio
async def test_complaint_window_timezone_aware():
    """Complaint with timezone-aware completed_at within window should pass."""
    from datetime import timezone

    visit = MagicMock()
    visit.completed_at = datetime.now(timezone.utc) - timedelta(hours=12)
    await validate_complaint_window(visit)
