#!/usr/bin/env bash
# Root: install/refresh the CCM systemd units from the deployed app and enable them. Re-run whenever a unit changes:
#   ssh ccm-droplet-root 'bash /srv/ccm/app/deploy/droplet/install-units.sh'
set -euo pipefail
install -m 644 /srv/ccm/app/deploy/droplet/systemd/ccm-*.service /srv/ccm/app/deploy/droplet/systemd/ccm-*.timer /etc/systemd/system/
chmod 755 /srv/ccm/app/deploy/cron.sh
systemctl daemon-reload
systemctl enable ccm-web.service
systemctl enable --now ccm-cron.timer ccm-backup.timer
systemctl list-timers 'ccm-*' --no-pager
