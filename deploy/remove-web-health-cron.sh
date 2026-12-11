#!/bin/bash
# Remove auto-restart cron (was causing brief outages when Next was wedged).
crontab -l 2>/dev/null | grep -v phoenix-web-health | crontab - || true
echo "removed phoenix-web-health from user crontab"