import io
from datetime import timedelta

from minio import Minio

from app.config import settings

_client: Minio | None = None


def _get_client() -> Minio:
    global _client
    if _client is None:
        _client = Minio(
            settings.MINIO_ENDPOINT,
            access_key=settings.MINIO_ACCESS_KEY,
            secret_key=settings.MINIO_SECRET_KEY,
            secure=settings.MINIO_USE_SSL,
        )
    return _client


def _ensure_bucket(bucket: str) -> None:
    client = _get_client()
    if not client.bucket_exists(bucket):
        client.make_bucket(bucket)


async def upload_file(key: str = "", data: bytes = b"", content_type: str = "application/octet-stream", bucket: str | None = None) -> None:
    bucket = bucket or settings.MINIO_BUCKET
    _ensure_bucket(bucket)
    client = _get_client()
    client.put_object(
        bucket,
        key,
        io.BytesIO(data),
        length=len(data),
        content_type=content_type,
    )


# Sync version for internal use (e.g., from evidence generation)
def upload_file_sync(key: str, data: bytes, content_type: str) -> None:
    bucket = settings.MINIO_BUCKET
    _ensure_bucket(bucket)
    client = _get_client()
    client.put_object(
        bucket,
        key,
        io.BytesIO(data),
        length=len(data),
        content_type=content_type,
    )


async def get_presigned_url(key: str = "", expires: int = 3600, bucket: str | None = None) -> str:
    bucket = bucket or settings.MINIO_BUCKET
    client = _get_client()
    return client.presigned_get_object(
        bucket,
        key,
        expires=timedelta(seconds=expires),
    )


def get_object(key: str) -> bytes:
    client = _get_client()
    response = client.get_object(settings.MINIO_BUCKET, key)
    try:
        return response.read()
    finally:
        response.close()
        response.release_conn()


def delete_object(key: str) -> None:
    client = _get_client()
    client.remove_object(settings.MINIO_BUCKET, key)
