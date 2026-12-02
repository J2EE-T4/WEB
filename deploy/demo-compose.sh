#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec docker compose --env-file "$root/.env.demo" -f "$root/compose.yml" -f "$root/compose.ec2.yml" -p interacthub-demo-20261202 "$@"
