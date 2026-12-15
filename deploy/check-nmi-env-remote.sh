#!/usr/bin/env bash
set -euo pipefail
ENV=/var/www/phoenix-wms/backend/.env
while IFS= read -r line; do
  key="${line%%=*}"
  val="${line#*=}"
  case "$key" in
    NMI_SECURITY_KEY|NMI_TOKENIZATION_KEY)
      echo "${key}=set chars=${#val}"
      ;;
    NMI_*)
      echo "${key}=${val}"
      ;;
  esac
done < <(grep '^NMI_' "$ENV" || true)