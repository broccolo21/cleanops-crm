# CleanOps Evidence CRM (CEC)

A product-ready CRM for cleaning companies to manage clients, schedule cleaning visits, capture before/after photographic evidence with client signatures, generate PDF evidence packs, and handle warranty complaints.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI + SQLAlchemy + Alembic |
| Frontend | Vite + React 18 + TypeScript + Tailwind CSS |
| Auth | Keycloak 26 (3 roles: admin, employee, client) |
| DB | PostgreSQL 16 |
| Storage | MinIO (images, PDFs, ZIPs) |
| PDF | WeasyPrint + Jinja2 |
| Email | aiosmtplib |
| Orchestration | docker-compose (5 services) |

## Quick Start

```bash
# Clone and enter directory
cd cleanops-crm

# Copy environment file
cp .env.example .env

# Start all services
docker compose up --build
```

Services will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000/api/v1/health
- **Keycloak Admin**: http://localhost:8180 (admin/admin)
- **MinIO Console**: http://localhost:9001 (minioadmin/minioadmin)

## Dev Users

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@cleanops.local | admin123 |
| Employee | employee1@cleanops.local | employee123 |
| Client | client1@cleanops.local | client123 |

## Workflow

1. **Admin** creates a client, site, employee, and job
2. **Admin** schedules a visit (assigns employee + date)
3. **Employee** starts the visit, uploads 2 before photos, 2 after photos, captures client signature (or marks absent), and completes the visit
4. System generates PDF evidence pack + ZIP archive
5. **Client** views completed visit, downloads PDF/ZIP
6. **Client** can file a complaint within 24 hours of visit completion
7. **Admin** reviews and resolves complaints

## API Docs

With the backend running: http://localhost:8000/docs

## Running Tests

```bash
docker compose exec backend pytest
```

## Project Structure

```
cleanops-crm/
├── docker-compose.yml
├── .env / .env.example
├── keycloak/realm-export.json
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app
│   │   ├── config.py        # Settings
│   │   ├── database.py      # SQLAlchemy engine
│   │   ├── dependencies.py  # JWT auth + RBAC
│   │   ├── models/          # 8+1 SQLAlchemy models
│   │   ├── routers/         # API endpoints
│   │   ├── services/        # Business logic
│   │   └── templates/       # PDF Jinja2 template
│   ├── alembic/             # DB migrations
│   └── tests/               # pytest suite
└── frontend/
    └── src/
        ├── config/           # Keycloak + API client
        ├── providers/        # Auth context
        ├── hooks/            # useAuth, useApi
        ├── components/       # Reusable UI
        └── pages/            # Role-based pages
```
