#!/usr/bin/env bash
set -euo pipefail
ENV=/var/www/phoenix-wms/backend/.env
FRAG=/tmp/phoenix-nmi-env.txt
cp "$ENV" "${ENV}.bak.$(date +%Y%m%d%H%M)"
grep -v '^NMI_' "$ENV" | grep -v '^# GATEWAY_ID' > /tmp/phoenix-env-merged
cat "$FRAG" >> /tmp/phoenix-env-merged
mv /tmp/phoenix-env-merged "$ENV"
cd /var/www/phoenix-wms && pm2 reload phoenix-wms-api --update-env
curl -fsS http://127.0.0.1:4020/api/health && echo