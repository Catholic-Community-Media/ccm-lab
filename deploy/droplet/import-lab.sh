#!/bin/zsh
# CUTOVER ONLY: MoonUnitAlpha ccm_lab → droplet ccm (must be empty). Stop the lab app and jobs first (Task 6 Step 4).
# One ssh session per host (MoonUnitAlpha locks out rapid reconnects); no password leaves either host.
#   deploy/droplet/import-lab.sh   (run from the repo on Prometheus)
set -euo pipefail
HOST="${CCM_DROPLET_HOST:-ccm-droplet}"
TABLES="payload_migrations pages shows news_stories events media users"
DUMP=$(mktemp /tmp/ccm-cutover.XXXXXX)
trap 'rm -f "$DUMP"' EXIT

echo "MoonUnitAlpha ccm_lab:"
ssh moonunitalpha "TABLES='$TABLES' zsh -s" > "$DUMP" <<'REMOTE'
set -euo pipefail
export PATH=/Applications/Postgres.app/Contents/Versions/18/bin:/usr/bin:/bin
for T in ${=TABLES}; do printf '  %-20s %s\n' $T "$(psql -h /tmp -d ccm_lab -tAc "select count(*) from $T")" >&2; done
pg_dump -h /tmp -Fc --no-owner --no-privileges ccm_lab
REMOTE
[[ -s "$DUMP" ]] || { echo "empty dump" >&2; exit 1; }

scp -q "$DUMP" "$HOST:/srv/ccm/backups/lab-cutover.dump"
echo "droplet ccm:"
ssh "$HOST" "TABLES='$TABLES' bash -s" <<'REMOTE'
set -euo pipefail
export PATH=/usr/lib/postgresql/18/bin:/usr/bin:/bin
DST="postgres://ccm:$(cat ~/.db-password)@127.0.0.1:5432/ccm"
N=$(psql "$DST" -tAc "select count(*) from information_schema.tables where table_schema='public'")
[[ "$N" == 0 ]] || { echo "droplet database is not empty ($N tables); refusing" >&2; exit 1; }
pg_restore --no-owner --no-privileges --role=ccm --exit-on-error -d "$DST" /srv/ccm/backups/lab-cutover.dump
for T in $TABLES; do printf '  %-20s %s\n' "$T" "$(psql "$DST" -tAc "select count(*) from $T")"; done
REMOTE
echo "The two lists must match row for row."
