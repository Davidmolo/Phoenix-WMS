#!/usr/bin/env bash
set -euo pipefail
ENV=/var/www/phoenix-wms/backend/.env
LINE='RELEASE_STAFF_EMAILS=cesar@phoenixcrossdock.com,cesar@phoenixcrossdocks.com'
python3 <<'PY'
from pathlib import Path
p = Path("/var/www/phoenix-wms/backend/.env")
text = p.read_text()
fixed = text.replace(
    "transact.phpRELEASE_STAFF_EMAILS=",
    "transact.php\nRELEASE_STAFF_EMAILS=",
)
if "RELEASE_STAFF_EMAILS=" not in fixed:
    fixed = fixed.rstrip() + "\nRELEASE_STAFF_EMAILS=cesar@phoenixcrossdock.com,cesar@phoenixcrossdocks.com\n"
else:
    import re
    fixed = re.sub(
        r"^RELEASE_STAFF_EMAILS=.*$",
        "RELEASE_STAFF_EMAILS=cesar@phoenixcrossdock.com,cesar@phoenixcrossdocks.com",
        fixed,
        flags=re.M,
    )
p.write_text(fixed)
PY
grep -E '^(NMI_CHARGE_URL|RELEASE_STAFF_EMAILS)=' "$ENV" || true
pm2 reload phoenix-wms-api --update-env
echo OK