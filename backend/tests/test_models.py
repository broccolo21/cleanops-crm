"""Tests for model instantiation and field defaults."""
import uuid
from datetime import date, time

from app.models.user import User
from app.models.client import Client
from app.models.site import Site
from app.models.employee import Employee
from app.models.job import Job
from app.models.visit import Visit
from app.models.evidence_media import EvidenceMedia
from app.models.complaint import Complaint
from app.models.complaint_media import ComplaintMedia


def test_user_model():
    user = User(
        id=uuid.uuid4(),
        keycloak_id="kc-123",
        email="test@test.com",
        first_name="Test",
        last_name="User",
        role="admin",
    )
    assert user.role == "admin"
    assert user.is_active is True


def test_client_model():
    client = Client(
        id=uuid.uuid4(),
        company_name="Test Co",
        address="123 Street",
        city="TestCity",
        postal_code="12345",
        email="info@test.com",
    )
    assert client.company_name == "Test Co"
    assert client.is_active is True
    assert client.user_id is None


def test_site_model():
    cid = uuid.uuid4()
    site = Site(
        id=uuid.uuid4(),
        client_id=cid,
        name="Main Office",
        address="456 Ave",
        city="TestCity",
        postal_code="67890",
    )
    assert site.client_id == cid


def test_employee_model():
    emp = Employee(
        id=uuid.uuid4(),
        user_id=uuid.uuid4(),
        employee_code="EMP001",
    )
    assert emp.employee_code == "EMP001"
    assert emp.is_active is True


def test_job_model():
    job = Job(
        id=uuid.uuid4(),
        client_id=uuid.uuid4(),
        site_id=uuid.uuid4(),
        title="Weekly Clean",
        recurrence="weekly",
        start_date=date(2026, 1, 1),
    )
    assert job.recurrence == "weekly"


def test_visit_model():
    visit = Visit(
        id=uuid.uuid4(),
        job_id=uuid.uuid4(),
        employee_id=uuid.uuid4(),
        scheduled_date=date(2026, 2, 8),
    )
    assert visit.status == "scheduled"
    assert visit.client_absent is False


def test_evidence_media_model():
    em = EvidenceMedia(
        id=uuid.uuid4(),
        visit_id=uuid.uuid4(),
        phase="before",
        sequence=1,
        storage_key="visits/test/before/1.jpg",
        original_filename="photo.jpg",
        content_type="image/jpeg",
        file_size=1024,
    )
    assert em.phase == "before"
    assert em.sequence == 1


def test_complaint_model():
    complaint = Complaint(
        id=uuid.uuid4(),
        visit_id=uuid.uuid4(),
        client_id=uuid.uuid4(),
        reason="Floors not cleaned properly",
    )
    assert complaint.status == "open"
    assert complaint.resolved_at is None


def test_complaint_media_model():
    cm = ComplaintMedia(
        id=uuid.uuid4(),
        complaint_id=uuid.uuid4(),
        sequence=1,
        storage_key="complaints/test/1.jpg",
        original_filename="evidence.jpg",
        content_type="image/jpeg",
        file_size=2048,
    )
    assert cm.sequence == 1
