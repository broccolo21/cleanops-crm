from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://cleanops:cleanops_secret@postgres:5432/cleanops"
    SECRET_KEY: str = "dev-secret-key"

    KEYCLOAK_URL: str = "http://keycloak:8080"
    KEYCLOAK_ISSUER_URL: str = ""
    KEYCLOAK_REALM: str = "cleanops"
    KEYCLOAK_FRONTEND_CLIENT_ID: str = "cec-frontend"
    KEYCLOAK_BACKEND_CLIENT_ID: str = "cec-backend"
    KEYCLOAK_BACKEND_CLIENT_SECRET: str = "backend-secret"

    MINIO_ENDPOINT: str = "minio:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin"
    MINIO_BUCKET: str = "cleanops-evidence"
    MINIO_USE_SSL: bool = False

    SMTP_HOST: str = "localhost"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = "noreply@cleanops.local"
    SMTP_USE_TLS: bool = True

    CORS_ORIGINS: str = "http://localhost:3000"

    @property
    def keycloak_issuer(self) -> str:
        base = self.KEYCLOAK_ISSUER_URL or self.KEYCLOAK_URL
        return f"{base}/realms/{self.KEYCLOAK_REALM}"

    @property
    def keycloak_jwks_url(self) -> str:
        return f"{self.KEYCLOAK_URL}/realms/{self.KEYCLOAK_REALM}/protocol/openid-connect/certs"

    class Config:
        env_file = ".env"


settings = Settings()
