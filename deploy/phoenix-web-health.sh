#!/bin/bash
# Run every 3 min from cron — restart Next if the UI stops answering (504 root cause).
set -euo pipefail
if curl -fsS -m 8 -o /dev/null http://127.0.0.1:3030/; then
  exit 0
fi
echo "$(date -Is) phoenix-wms-web health failed — restarting" >> /var/www/phoenix-wms/logs/web-health.log
pm2 restart phoenix-wms-web --update-env