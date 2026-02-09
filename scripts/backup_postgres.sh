#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# CleanOps CRM - PostgreSQL Backup Script
# Creates a compressed SQL dump with 14-day retention.
# =============================================================================

APP_DIR="/opt/cleanops-crm"
BACKUP_DIR="/opt/cleanops-crm/backups"
RETENTION_DAYS=14

cd "$APP_DIR"

# Load env
set -a
source .env.prod
set +a

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/cleanops_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting PostgreSQL backup..."

# Dump via the running postgres container
docker compose -f docker-compose.prod.yml exec -T postgres \
    pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
    --no-owner --no-privileges \
    | gzip > "$BACKUP_FILE"

SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo "[$(date)] Backup created: $BACKUP_FILE ($SIZE)"

# Prune old backups
DELETED=$(find "$BACKUP_DIR" -name "cleanops_*.sql.gz" -mtime +${RETENTION_DAYS} -print -delete | wc -l)
if [ "$DELETED" -gt 0 ]; then
    echo "[$(date)] Pruned $DELETED backup(s) older than ${RETENTION_DAYS} days."
fi

echo "[$(date)] Backup complete."
