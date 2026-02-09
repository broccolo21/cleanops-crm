import io
import uuid
import base64
import zipfile
from datetime import datetime

from jinja2 import Environment, FileSystemLoader
from weasyprint import HTML
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.visit import Visit
from app.models.evidence_media import EvidenceMedia
from app.services import storage_service

_jinja_env: Environment | None = None


def _get_jinja_env() -> Environment:
    global _jinja_env
    if _jinja_env is None:
        import os
        template_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "templates")
        _jinja_env = Environment(loader=FileSystemLoader(template_dir))
    return _jinja_env


async def _load_visit(db: AsyncSession, visit_id: uuid.UUID) -> Visit:
    result = await db.execute(
        select(Visit)
        .options(
            selectinload(Visit.job),
            selectinload(Visit.employee),
            selectinload(Visit.evidence_media),
        )
        .where(Visit.id == visit_id)
    )
    visit = result.scalar_one_or_none()
    if not visit:
        raise ValueError(f"Visit {visit_id} not found")
    return visit


def _load_image_base64(storage_key: str) -> str:
    data = storage_service.get_object(storage_key)
    b64 = base64.b64encode(data).decode("utf-8")
    return f"data:image/jpeg;base64,{b64}"


async def generate_evidence_pdf(visit_id: uuid.UUID, db: AsyncSession) -> bytes:
    visit = await _load_visit(db, visit_id)

    before_images = []
    after_images = []
    for media in sorted(visit.evidence_media, key=lambda m: (m.phase, m.sequence)):
        try:
            b64 = _load_image_base64(media.storage_key)
        except Exception:
            b64 = ""
        if media.phase == "before":
            before_images.append(b64)
        else:
            after_images.append(b64)

    signature_b64 = ""
    if visit.signature_storage_key:
        try:
            data = storage_service.get_object(visit.signature_storage_key)
            signature_b64 = f"data:image/png;base64,{base64.b64encode(data).decode('utf-8')}"
        except Exception:
            pass

    env = _get_jinja_env()
    template = env.get_template("evidence_pack.html")
    html_content = template.render(
        visit=visit,
        before_images=before_images,
        after_images=after_images,
        signature_b64=signature_b64,
        generated_at=datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC"),
    )

    pdf_bytes = HTML(string=html_content).write_pdf()
    return pdf_bytes


async def generate_evidence_zip(visit_id: uuid.UUID, db: AsyncSession) -> bytes:
    visit = await _load_visit(db, visit_id)

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        # Add images
        for media in visit.evidence_media:
            try:
                data = storage_service.get_object(media.storage_key)
                zf.writestr(f"{media.phase}/{media.sequence}_{media.original_filename}", data)
            except Exception:
                pass

        # Add signature
        if visit.signature_storage_key:
            try:
                data = storage_service.get_object(visit.signature_storage_key)
                zf.writestr("signature.png", data)
            except Exception:
                pass

        # Add PDF
        if visit.pdf_storage_key:
            try:
                data = storage_service.get_object(visit.pdf_storage_key)
                zf.writestr("evidence-pack.pdf", data)
            except Exception:
                pass

    return buf.getvalue()
