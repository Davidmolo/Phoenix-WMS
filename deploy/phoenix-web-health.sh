#!/bin/bash
# Optional monitor only — logs if UI stops answering; does NOT restart (no surprise downtime).
set -euo pipefail
LOG=/var/www/phoenix-wms/logs/web-health.log
if curl -fsS -m 8 -o /dev/null http://127.0.0.1:3030/; then
  exit 0
fi
echo "$(date -Is) phoenix-wms-web not responding on 3030 — check pm2 logs/web-error.log" >> "$LOG"