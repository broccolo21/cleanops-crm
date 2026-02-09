#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# CleanOps CRM - Ubuntu VPS Deployment Script
# Tested on Ubuntu 22.04+ / Debian 12+
# Run as root or with sudo.
# =============================================================================

APP_DIR="/opt/cleanops-crm"

echo "=== CleanOps CRM Deployment ==="

# ---- 1. System updates & dependencies --------------------------------------
echo "[1/6] Installing system dependencies..."
apt-get update -qq
apt-get install -y -qq ca-certificates curl gnupg ufw

# ---- 2. Install Docker (official repo) -------------------------------------
echo "[2/6] Installing Docker..."
if ! command -v docker &>/dev/null; then
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
    chmod a+r /etc/apt/keyrings/docker.asc
    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
      https://download.docker.com/linux/ubuntu \
      $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" \
      > /etc/apt/sources.list.d/docker.list
    apt-get update -qq
    apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-compose-plugin
    systemctl enable --now docker
    echo "  Docker installed."
else
    echo "  Docker already installed."
fi

# ---- 3. Firewall -----------------------------------------------------------
echo "[3/6] Configuring firewall..."
ufw --force reset >/dev/null 2>&1
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment "SSH"
ufw allow 80/tcp comment "HTTP"
ufw allow 443/tcp comment "HTTPS"
ufw --force enable
echo "  Firewall configured: SSH + HTTP + HTTPS only."

# ---- 4. Deploy application -------------------------------------------------
echo "[4/6] Setting up application directory..."
if [ ! -d "$APP_DIR" ]; then
    echo "  ERROR: $APP_DIR does not exist."
    echo "  Clone the repo first: git clone <repo-url> $APP_DIR"
    exit 1
fi

cd "$APP_DIR"

if [ ! -f ".env.prod" ]; then
    echo "  ERROR: .env.prod not found in $APP_DIR"
    echo "  Copy .env.prod.example to .env.prod and fill in all values."
    exit 1
fi

# Verify no placeholder passwords remain
if grep -q "CHANGE_ME" .env.prod; then
    echo "  ERROR: .env.prod still contains CHANGE_ME placeholders."
    echo "  Replace ALL placeholder values before deploying."
    exit 1
fi

# ---- 5. Build & start ------------------------------------------------------
echo "[5/6] Building and starting services..."
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build

echo "  Waiting for services to become healthy..."
sleep 10

MAX_WAIT=180
WAITED=0
while [ $WAITED -lt $MAX_WAIT ]; do
    HEALTHY=$(docker compose -f docker-compose.prod.yml ps --format json 2>/dev/null | grep -c '"healthy"' || true)
    TOTAL=$(docker compose -f docker-compose.prod.yml ps --format json 2>/dev/null | wc -l || true)
    if [ "$HEALTHY" -ge 4 ] 2>/dev/null; then
        break
    fi
    sleep 5
    WAITED=$((WAITED + 5))
    echo "  ... waiting ($WAITED/${MAX_WAIT}s)"
done

# ---- 6. Install backup cron ------------------------------------------------
echo "[6/6] Installing daily backup cron..."
CRON_LINE="0 2 * * * ${APP_DIR}/scripts/backup_postgres.sh >> /var/log/cleanops-backup.log 2>&1"
(crontab -l 2>/dev/null | grep -v "backup_postgres.sh" ; echo "$CRON_LINE") | crontab -
echo "  Backup cron installed (daily at 02:00)."

echo ""
echo "=== Deployment complete ==="
echo ""
echo "Services:"
docker compose -f docker-compose.prod.yml ps
echo ""
DOMAIN=$(grep "^DOMAIN=" .env.prod | cut -d= -f2)
echo "URLs:"
echo "  Frontend:  https://crm.${DOMAIN}"
echo "  API:       https://api.${DOMAIN}/api/v1/health"
echo "  Keycloak:  https://auth.${DOMAIN}"
echo ""
echo "Next steps:"
echo "  1. Verify DNS records point to this server"
echo "  2. Run: bash scripts/smoke_test.sh"
echo "  3. Log into Keycloak admin and update cec-frontend redirect URIs"
echo "     to https://crm.${DOMAIN}/*"
