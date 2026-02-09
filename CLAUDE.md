# CLAUDE.md - CleanOps Evidence CRM

## Project Overview
CleanOps Evidence CRM (CEC) - A cleaning company CRM for managing clients, scheduling visits, capturing photographic evidence, generating PDF evidence packs, and handling warranty complaints.

## Quick Commands
- `docker compose up --build` - Start all services
- `docker compose exec backend pytest` - Run backend tests
- `docker compose exec backend alembic upgrade head` - Run migrations
- `cd frontend && npm run build` - Build frontend

## Architecture
- **Backend**: FastAPI (Python 3.12) at port 8000
- **Frontend**: React 18 + TypeScript + Tailwind at port 3000
- **Auth**: Keycloak 26 at port 8180, realm "cleanops", PKCE S256
- **DB**: PostgreSQL 16 at port 5432
- **Storage**: MinIO at port 9000 (console 9001)

## Key Patterns
- All backend services use async SQLAlchemy with `AsyncSession`
- Database uses UUID primary keys, soft deletes via `is_active` flag
- JWT tokens validated via Keycloak JWKS endpoint
- RBAC enforced via `require_role()` dependency
- Pydantic schemas with `from_attributes=True` for ORM serialization
- MinIO stores evidence in `cleanops-evidence` bucket under `visits/{id}/` and `complaints/{id}/`
- Evidence PDFs use Jinja2 + WeasyPrint with base64-embedded images

## Database
- 9 tables: users, clients, sites, employees, jobs, visits, evidence_media, complaints, complaint_media
- Migrations via Alembic (async)
- `alembic/versions/001_initial.py` contains full schema

## API Structure
All endpoints under `/api/v1`. Three role-based access patterns:
- Admin: Full CRUD on all entities
- Employee: Today's visits, evidence workflow (start/upload/sign/complete)
- Client: View visits, download evidence, file complaints (24h window)

## Testing
- `tests/test_models.py` - Model instantiation
- `tests/test_rbac.py` - Role-based access control
- `tests/test_complaint_window.py` - 24-hour complaint window validation
