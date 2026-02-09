import logging
from email.message import EmailMessage

import aiosmtplib
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings

logger = logging.getLogger(__name__)


async def send_email(to: str, subject: str, body: str) -> bool:
    if not settings.SMTP_HOST or not settings.SMTP_USER:
        logger.warning("SMTP not configured, skipping email to %s: %s", to, subject)
        return False

    msg = EmailMessage()
    msg["From"] = settings.SMTP_FROM
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)

    try:
        await aiosmtplib.send(
            msg,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            username=settings.SMTP_USER or None,
            password=settings.SMTP_PASSWORD or None,
            use_tls=settings.SMTP_USE_TLS,
        )
        return True
    except Exception as e:
        logger.error("Failed to send email to %s: %s", to, e)
        return False


async def send_complaint_notification(complaint, db: AsyncSession) -> bool:
    from app.models.user import User
    from app.models.client import Client

    # Find admin users to notify
    result = await db.execute(select(User).where(User.role == "admin", User.is_active == True))
    admins = result.scalars().all()

    # Get client name
    client_name = "Unknown"
    if complaint.client_id:
        client = (
            await db.execute(select(Client).where(Client.id == complaint.client_id))
        ).scalar_one_or_none()
        if client:
            client_name = client.company_name

    visit_date = str(complaint.visit_id)

    for admin in admins:
        subject = f"New Complaint from {client_name}"
        body = (
            f"A new complaint has been filed.\n\n"
            f"Client: {client_name}\n"
            f"Reason: {complaint.reason}\n\n"
            f"Please log in to the CRM to review and respond."
        )
        await send_email(admin.email, subject, body)

    return True
