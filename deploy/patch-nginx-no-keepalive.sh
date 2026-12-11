#!/bin/bash
set -euo pipefail
F=/etc/nginx/sites-available/phoenix-wms
sudo sed -i '/keepalive 8;/d' "$F"
sudo nginx -t
sudo systemctl reload nginx
echo "phoenix-wms nginx: removed upstream keepalive"