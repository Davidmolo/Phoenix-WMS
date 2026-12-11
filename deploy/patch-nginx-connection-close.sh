#!/bin/bash
set -euo pipefail
F=/etc/nginx/sites-available/phoenix-wms
sudo sed -i 's/proxy_set_header Connection "";/proxy_set_header Connection "close";/g' "$F"
sudo nginx -t
sudo systemctl reload nginx
echo "nginx: Connection close for phoenix-wms"