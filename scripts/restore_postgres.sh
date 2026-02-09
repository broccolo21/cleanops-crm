#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# CleanOps CRM - PostgreSQL Restore Script
# Usage: ./restore_postgres.sh <backup_file.sql.gz>
# =============================================================================

APP_DIR="/opt/cleanops-crm"

if [ $# -ne 1 ]; then
    echo "Usage: $0 <backup_file.sql.gz>"
    echo ""
    echo "Available backups:"
    ls -lh "${APP_DIR}/backups/"cleanops_*.sql.gz 2>/dev/null || echo "  No backups found."
    exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
    echo "ERROR: File not found: $BACKUP_FILE"
    exit 1
fi

cd "$APP_DIR"

# Load env
set -a
source .env.prod
set +a

echo "=== CleanOps CRM Database Restore ==="
echo "Backup file: $BACKUP_FILE"
echo ""
echo "WARNING: This will DROP and recreate all tables in the '${POSTGRES_DB}' database."
read -rp "Continue? (type 'yes' to confirm): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    echo "Aborted."
    exit 0
fi

echo ""
echo "[1/3] Stopping backend to prevent writes..."
docker compose -f docker-compose.prod.yml stop backend

echo "[2/3] Restoring database..."
gunzip -c "$BACKUP_FILE" | docker compose -f docker-compose.prod.yml exec -T postgres \
    psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" --single-transaction -q

echo "[3/3] Restarting backend..."
docker compose -f docker-compose.prod.yml start backend

echo ""
echo "Restore complete. Verify with: bash scripts/smoke_test.sh"
