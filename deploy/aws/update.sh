#!/bin/bash
# Fetches the newest version that GitHub has made and starts it. Does nothing when there is none.
set -euo pipefail
cd /opt/vitopia
exec 9> /run/vitopia-update.lock; flock -n 9 || exit 0
for name in SITE_URL NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY DATABASE_URL SUPABASE_SECRET_KEY AUTH_SECRET VOTE_SECRET; do
  grep -qE "^$name=.+" website.env || { echo "$name is empty in /opt/vitopia/website.env"; exit 1; }
done
docker compose pull -q
docker compose up -d --remove-orphans --wait --wait-timeout 120
docker image prune -f > /dev/null
