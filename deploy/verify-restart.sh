#!/usr/bin/env bash
set -euo pipefail
umask 077
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
compose() { bash deploy/demo-compose.sh "$@"; }
counts() { compose exec -T postgres sh -c 'exec psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At' < deploy/database-counts.sql; }
counts > .local-demo/counts-before-restart.json
compose exec -T redis sh -c 'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli SET demo:restart-check preserved' >/dev/null
compose restart
compose up -d --wait
counts > .local-demo/counts-after-restart.json
cmp .local-demo/counts-before-restart.json .local-demo/counts-after-restart.json
printf 'PASS PostgreSQL row counts unchanged after full stack restart\n'
value="$(compose exec -T redis sh -c 'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli GET demo:restart-check')"
test "$value" = preserved
printf 'PASS Redis canary preserved after restart\n'
DEMO_URL=https://18.143.88.206 node scripts/verify-demo.mjs --restart-check
