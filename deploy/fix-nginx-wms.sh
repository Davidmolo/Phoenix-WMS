#!/bin/bash
set -euo pipefail
F=/etc/nginx/sites-available/phoenix-wms
sudo sed -i '/proxy_set_header Upgrade/d' "$F"
sudo sed -i 's/proxy_set_header Connection "upgrade";/proxy_set_header Connection "";/g' "$F"
sudo sed -i 's/proxy_read_timeout 60s;/proxy_read_timeout 120s;/g' "$F"
sudo sed -i 's/proxy_send_timeout 60s;/proxy_send_timeout 120s;/g' "$F"
sudo sed -i 's/proxy_connect_timeout 10s;/proxy_connect_timeout 15s;/g' "$F"
sudo nginx -t
sudo systemctl reload nginx
echo "phoenix-wms nginx reloaded"