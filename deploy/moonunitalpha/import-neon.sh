#!/bin/zsh
# CUTOVER: Neon production → MoonUnitAlpha ccm_lab, then point the lab at it, resume jobs, start nightly backups.
# Secrets stay on the host. Run from the repo on Prometheus: deploy/moonunitalpha/import-neon.sh
set -euo pipefail
ssh moonunitalpha 'zsh -s' <<'REMOTE'
set -euo pipefail
export PATH=/Applications/Postgres.app/Contents/Versions/18/bin:/usr/bin:/bin:/usr/sbin:/sbin
APP=~/apps/ccm-lab
ENVF=$APP/.env.production
SRC=$(grep -E '^DATABASE_URI=' $ENVF | head -1 | cut -d= -f2- | tr -d "\"'" | sed 's/-pooler\././')
[[ "$SRC" == *neon.tech* ]] || { echo "DATABASE_URI is not Neon (already moved?); refusing" >&2; exit 1; }
DST="postgres://ccm:$(cat ~/apps/.ccm-db-password)@127.0.0.1:5432/ccm_lab"
N=$(psql "$DST" -tAc "select count(*) from information_schema.tables where table_schema='public'")
[[ "$N" == 0 ]] || { echo "ccm_lab is not empty ($N tables); refusing" >&2; exit 1; }
launchctl bootout "gui/$(id -u)/com.cdecker.ccm-lab-cron" 2>/dev/null || true
launchctl bootout "gui/$(id -u)/com.cdecker.ccm-lab" 2>/dev/null || true
pg_dump "$SRC" -Fc --no-owner --no-privileges -f $APP/logs/neon-cutover.dump
pg_restore --no-owner --no-privileges --role=ccm --exit-on-error -d "$DST" $APP/logs/neon-cutover.dump
for T in payload_migrations pages shows news_stories events media users; do
  printf '%-20s src=%s dst=%s\n' "$T" "$(psql "$SRC" -tAc "select count(*) from $T")" "$(psql "$DST" -tAc "select count(*) from $T")"
done
cp $ENVF $ENVF.neon-backup && chmod 600 $ENVF.neon-backup
sed -i '' "s|^DATABASE_URI=.*|DATABASE_URI=$DST|" $ENVF
rm -rf $APP/.next/cache
launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/com.cdecker.ccm-lab.plist
launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/com.cdecker.ccm-lab-cron.plist
if ! launchctl print "gui/$(id -u)/com.cdecker.ccm-backup" >/dev/null 2>&1; then
  cp $APP/deploy/moonunitalpha/com.cdecker.ccm-backup.plist ~/Library/LaunchAgents/
  launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/com.cdecker.ccm-backup.plist
fi
for i in {1..30}; do
  CODE=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4177/lab-access || true); [[ "$CODE" == 200 ]] && break; sleep 2
done
echo "lab-access: $CODE"
# First backup now, so a bad R2 key shows up today rather than tomorrow morning.
launchctl kickstart "gui/$(id -u)/com.cdecker.ccm-backup"
sleep 20
tail -3 $APP/logs/backup.log
REMOTE
