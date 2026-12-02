#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
docker run --rm \
  -v "$root/shared/letsencrypt:/etc/letsencrypt" \
  -v "$root/shared/acme:/var/www/acme" \
  certbot/certbot:latest renew --quiet --cert-name 18.143.88.206
bash "$root/deploy/demo-compose.sh" exec -T web nginx -t
bash "$root/deploy/demo-compose.sh" exec -T web nginx -s reload
