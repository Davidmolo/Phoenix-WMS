#!/usr/bin/env bash
# Production: restrict ship / BOL close to approved release staff (Cesar until more hires).
set -euo pipefail
ENV_FILE="${1:-/var/www/phoenix-wms/backend/.env}"
LINE='RELEASE_STAFF_EMAILS=cesar@phoenixcrossdock.com,cesar@phoenixcrossdocks.com'
if grep -q '^RELEASE_STAFF_EMAILS=' "$ENV_FILE" 2>/dev/null; then
  sed -i.bak "s|^RELEASE_STAFF_EMAILS=.*|$LINE|" "$ENV_FILE"
else
  printf '\n%s\n' "$LINE" >> "$ENV_FILE"
fi
pm2 reload phoenix-wms-api --update-env
echo "Set $LINE and reloaded API."