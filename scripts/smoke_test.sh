#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# CleanOps CRM - Smoke Test
# Validates all public endpoints are reachable and healthy.
# =============================================================================

APP_DIR="/opt/cleanops-crm"

# Allow override via argument or env
if [ $# -ge 1 ]; then
    DOMAIN="$1"
elif [ -f "${APP_DIR}/.env.prod" ]; then
    DOMAIN=$(grep "^DOMAIN=" "${APP_DIR}/.env.prod" | cut -d= -f2)
else
    echo "Usage: $0 <domain>"
    echo "   or: set DOMAIN in ${APP_DIR}/.env.prod"
    exit 1
fi

PASS=0
FAIL=0

check() {
    local label="$1"
    local url="$2"
    local expect="${3:-200}"

    HTTP_CODE=$(curl -sf -o /dev/null -w "%{http_code}" --max-time 10 "$url" 2>/dev/null || echo "000")

    if [ "$HTTP_CODE" = "$expect" ]; then
        echo "  PASS  $label ($url) -> $HTTP_CODE"
        PASS=$((PASS + 1))
    else
        echo "  FAIL  $label ($url) -> $HTTP_CODE (expected $expect)"
        FAIL=$((FAIL + 1))
    fi
}

echo "=== CleanOps CRM Smoke Test ==="
echo "Domain: $DOMAIN"
echo ""

check "Frontend (HTTPS)"          "https://crm.${DOMAIN}/"
check "API health"                "https://api.${DOMAIN}/api/v1/health"
check "Keycloak discovery"        "https://auth.${DOMAIN}/realms/cleanops/.well-known/openid-configuration"
check "Frontend (HTTP redirect)"  "http://crm.${DOMAIN}/" "301"

echo ""
echo "Results: $PASS passed, $FAIL failed"

if [ "$FAIL" -gt 0 ]; then
    echo "STATUS: UNHEALTHY"
    exit 1
else
    echo "STATUS: HEALTHY"
    exit 0
fi
