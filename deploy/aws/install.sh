#!/bin/bash
# Prepares a new Ubuntu 24.04 server. Safe to run again: it never overwrites settings that are already there.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo."; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd); TO=/opt/vitopia
export DEBIAN_FRONTEND=noninteractive
apt-get update -q && apt-get install -yq docker.io docker-compose-v2 unattended-upgrades openssl
systemctl enable --now docker unattended-upgrades
install -d -m 700 "$TO"
[ "$HERE" = "$TO" ] || install -m 600 "$HERE/compose.yml" "$HERE/Caddyfile" "$TO/"
[ "$HERE" = "$TO" ] || install -m 700 "$HERE/update.sh" "$TO/"
chmod 644 "$TO/Caddyfile"
if [ ! -f "$TO/website.env" ]; then
  umask 077
  sed -e "s|^AUTH_SECRET=.*|AUTH_SECRET=$(openssl rand -hex 48)|" -e "s|^VOTE_SECRET=.*|VOTE_SECRET=$(openssl rand -hex 48)|" "$HERE/website.env.example" > "$TO/website.env"
fi
[ -f "$TO/.env" ] || { umask 077; printf 'SITE_HOST=vitopia27awstest.protryx.com\nCOPIES=%s\nIMAGE=ghcr.io/riteshtummalawork/vitopia-website:aws-copy\n' "$(nproc)" > "$TO/.env"; }
cat > /etc/systemd/system/vitopia-update.service <<'U'
[Unit]
Description=Bring the VITOPIA website up to date
After=docker.service network-online.target
Wants=network-online.target
[Service]
Type=oneshot
ExecStart=/opt/vitopia/update.sh
U
cat > /etc/systemd/system/vitopia-update.timer <<'U'
[Unit]
Description=Look for a new version of the VITOPIA website every two minutes
[Timer]
OnBootSec=1min
OnUnitInactiveSec=2min
[Install]
WantedBy=timers.target
U
systemctl daemon-reload
echo "Ready. Next: fill in $TO/website.env, then run: sudo $TO/update.sh && sudo systemctl enable --now vitopia-update.timer"
