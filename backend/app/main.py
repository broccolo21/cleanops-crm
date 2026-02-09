from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from minio import Minio

from app.config import settings
from app.routers import health, auth, clients, sites, employees, jobs, visits, evidence, complaints


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure MinIO bucket exists
    try:
        client = Minio(
            settings.MINIO_ENDPOINT,
            access_key=settings.MINIO_ACCESS_KEY,
            secret_key=settings.MINIO_SECRET_KEY,
            secure=settings.MINIO_USE_SSL,
        )
        if not client.bucket_exists(settings.MINIO_BUCKET):
            client.make_bucket(settings.MINIO_BUCKET)
    except Exception:
        pass  # Will be caught by health check
    yield


app = FastAPI(
    title="CleanOps Evidence CRM",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.CORS_ORIGINS.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(clients.router, prefix="/api/v1")
app.include_router(sites.router, prefix="/api/v1")
app.include_router(employees.router, prefix="/api/v1")
app.include_router(jobs.router, prefix="/api/v1")
app.include_router(visits.router, prefix="/api/v1")
app.include_router(evidence.router, prefix="/api/v1")
app.include_router(complaints.router, prefix="/api/v1")
