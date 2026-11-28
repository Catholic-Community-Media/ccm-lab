#!/usr/bin/env bash
# Root: install/refresh the CCM systemd units from the deployed app and enable them. Re-run whenever a unit changes:
#   ssh ccm-droplet-root 'bash /srv/ccm/app/deploy/droplet/install-units.sh'
# Trial/staging (the lab on MoonUnitAlpha is still live): CCM_TIMERS=off installs everything but starts only the site,
# so jobs don't send duplicate emails and the 2:30 backup doesn't overwrite the lab's same-named R2 dump.
#   ssh ccm-droplet-root 'CCM_TIMERS=off bash /srv/ccm/app/deploy/droplet/install-units.sh'
set -euo pipefail
install -m 644 /srv/ccm/app/deploy/droplet/systemd/ccm-*.service /srv/ccm/app/deploy/droplet/systemd/ccm-*.timer /etc/systemd/system/
chmod 755 /srv/ccm/app/deploy/cron.sh
systemctl daemon-reload
systemctl enable ccm-web.service
if [[ "${CCM_TIMERS:-on}" == on ]]; then
  systemctl enable --now ccm-cron.timer ccm-backup.timer
else
  systemctl disable --now ccm-cron.timer ccm-backup.timer 2>/dev/null || true
  echo "timers OFF (trial): enable at cutover with: systemctl enable --now ccm-cron.timer ccm-backup.timer"
fi
systemctl list-timers 'ccm-*' --no-pager
