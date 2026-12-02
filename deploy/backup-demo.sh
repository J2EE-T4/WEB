#!/usr/bin/env bash
set -euo pipefail
umask 077
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
destination="$root/backups/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$destination"
compose() { bash "$root/deploy/demo-compose.sh" "$@"; }
compose exec -T postgres sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$destination/postgres.dump"
compose exec -T postgres pg_restore --list < "$destination/postgres.dump" > "$destination/postgres-contents.txt"
compose exec -T redis sh -c 'export REDISCLI_AUTH="$REDIS_PASSWORD"; redis-cli SAVE >/dev/null; cat /data/dump.rdb' > "$destination/redis.rdb"
tar -czf "$destination/private-config.tar.gz" -C "$root" .env.demo compose.yml compose.ec2.yml shared/nginx.conf shared/letsencrypt
chmod 600 "$destination"/*
sha256sum "$destination/postgres.dump" "$destination/redis.rdb" "$destination/private-config.tar.gz" > "$destination/SHA256SUMS"
printf 'Private backup complete: %s\n' "$destination"
du -h "$destination/postgres.dump" "$destination/redis.rdb" "$destination/private-config.tar.gz"
