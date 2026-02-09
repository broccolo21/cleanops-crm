# CleanOps CRM - Production Deployment Guide

## Prerequisites

- Ubuntu 22.04+ VPS (2+ vCPU, 4+ GB RAM, 40+ GB disk)
- A registered domain (e.g. `example.com`)
- SSH root access to the VPS
- SMTP credentials for email notifications (optional)

## 1. DNS Records

Create three A records pointing to your VPS public IP:

| Type | Name              | Value          | TTL  |
|------|-------------------|----------------|------|
| A    | crm.example.com   | YOUR_VPS_IP    | 300  |
| A    | api.example.com   | YOUR_VPS_IP    | 300  |
| A    | auth.example.com  | YOUR_VPS_IP    | 300  |

Wait for DNS propagation before deploying (check with `dig crm.example.com`).

## 2. Server Setup

```bash
# Clone repo to /opt
ssh root@YOUR_VPS_IP
git clone https://github.com/YOUR_ORG/cleanops-crm.git /opt/cleanops-crm
cd /opt/cleanops-crm
```

## 3. Configure Environment

```bash
cp .env.prod.example .env.prod
nano .env.prod
```

Fill in every value. Generate strong passwords:

```bash
# Generate a 64-char secret key
openssl rand -hex 32

# Generate strong passwords
openssl rand -base64 24
```

### Required variables

| Variable | Description |
|----------|-------------|
| `DOMAIN` | Your base domain (e.g. `example.com`) |
| `ACME_EMAIL` | Email for Let's Encrypt certificate notifications |
| `POSTGRES_PASSWORD` | Database password (min 20 chars) |
| `SECRET_KEY` | FastAPI session signing key (64 hex chars) |
| `KEYCLOAK_ADMIN_USER` | Keycloak admin username |
| `KEYCLOAK_ADMIN_PASSWORD` | Keycloak admin password (min 16 chars) |
| `KEYCLOAK_BACKEND_CLIENT_SECRET` | Backend-to-Keycloak client secret |
| `MINIO_ACCESS_KEY` | MinIO access key (min 8 chars) |
| `MINIO_SECRET_KEY` | MinIO secret key (min 16 chars) |
| `SMTP_*` | SMTP server details for email notifications |

## 4. Deploy

```bash
chmod +x scripts/*.sh
sudo bash scripts/deploy_ubuntu.sh
```

This script will:
1. Install Docker and Docker Compose
2. Configure UFW firewall (SSH + HTTP + HTTPS only)
3. Build and start all containers
4. Install daily backup cron (02:00 UTC)

## 5. Post-Deployment: Keycloak Configuration

After first deployment, update the Keycloak client redirect URIs:

1. Go to `https://auth.example.com`
2. Log in with admin credentials
3. Select realm **cleanops**
4. Go to **Clients** > **cec-frontend**
5. Update:
   - **Root URL**: `https://crm.example.com`
   - **Valid redirect URIs**: `https://crm.example.com/*`
   - **Web origins**: `https://crm.example.com`
6. Click **Save**

## 6. Verify

```bash
bash scripts/smoke_test.sh
```

Expected output:
```
  PASS  Frontend (HTTPS)         -> 200
  PASS  API health               -> 200
  PASS  Keycloak discovery       -> 200
  PASS  Frontend (HTTP redirect) -> 301
STATUS: HEALTHY
```

## Operations

### View logs

```bash
cd /opt/cleanops-crm
docker compose -f docker-compose.prod.yml logs -f              # all
docker compose -f docker-compose.prod.yml logs -f backend      # backend only
docker compose -f docker-compose.prod.yml logs -f keycloak     # keycloak only
```

### Update (deploy new code)

```bash
cd /opt/cleanops-crm
git pull origin main
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
bash scripts/smoke_test.sh
```

### Rollback

```bash
cd /opt/cleanops-crm
git log --oneline -10                          # find target commit
git checkout <commit-hash>
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
bash scripts/smoke_test.sh
```

### Run database migrations

```bash
docker compose -f docker-compose.prod.yml exec backend alembic upgrade head
```

### Manual backup

```bash
bash scripts/backup_postgres.sh
ls -lh backups/
```

### Restore from backup

```bash
bash scripts/restore_postgres.sh backups/cleanops_20260209_020000.sql.gz
```

### Restart a single service

```bash
docker compose -f docker-compose.prod.yml restart backend
```

### Stop everything

```bash
docker compose -f docker-compose.prod.yml down
```

### Stop and wipe all data (destructive)

```bash
docker compose -f docker-compose.prod.yml down -v
```

## Security Notes

### Exposed ports
Only ports **80** (HTTP, redirects to HTTPS) and **443** (HTTPS) are exposed.
All inter-service communication uses an internal Docker bridge network.
PostgreSQL, MinIO, and Keycloak are **not** reachable from the internet.

### HTTPS
Caddy automatically provisions and renews Let's Encrypt TLS certificates.
HTTP requests are automatically redirected to HTTPS.

### Keycloak admin
The admin console is accessible at `https://auth.example.com`.
After initial setup, consider restricting admin access via Keycloak's
built-in IP allowlisting or changing the admin password.

### MinIO
The MinIO console is **not** exposed publicly. Object storage is only
accessible through the backend API. If you need direct MinIO access,
SSH tunnel: `ssh -L 9001:localhost:9001 root@VPS_IP` and then
browse `http://localhost:9001`.

### Database
PostgreSQL is only accessible within the Docker network.
Automated backups run daily at 02:00 UTC with 14-day retention.
Backups are stored at `/opt/cleanops-crm/backups/`.

### Secrets
- Never commit `.env.prod` to version control
- Rotate `SECRET_KEY` and database passwords periodically
- Use a password manager for all credentials

## Architecture Diagram

```
Internet
  |
  v
[Caddy :80/:443]  <-- automatic HTTPS via Let's Encrypt
  |
  +---> crm.DOMAIN   ---> [frontend :80]       (nginx, static SPA)
  +---> api.DOMAIN   ---> [backend :8000]       (FastAPI/uvicorn)
  +---> auth.DOMAIN  ---> [keycloak :8080]      (Keycloak 26)
                           |
                           v
                     [postgres :5432]            (PostgreSQL 16)
                     [minio :9000]               (MinIO S3)
```

All services run on an internal Docker bridge network.
Only Caddy binds to the host network.
