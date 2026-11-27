#!/bin/zsh
# Postgres 18 for the CCM lab on MoonUnitAlpha, from Postgres.app's self-contained bundle (no Homebrew on this host:
# a brew install once upgraded shared dylibs and broke the host's other Node services). Idempotent. From the repo:
#   ssh moonunitalpha 'zsh -s' < deploy/moonunitalpha/setup-pg.sh
# Don't open the Postgres.app GUI on this host; it would try to manage its own server.
set -euo pipefail
BIN=/Applications/Postgres.app/Contents/Versions/18/bin
DATA=$HOME/apps/pg18-data
export PATH=$BIN:/usr/bin:/bin:/usr/sbin:/sbin
if lsof -nP -iTCP:5432 -sTCP:LISTEN >/dev/null && ! launchctl print "gui/$(id -u)/com.cdecker.ccm-pg" >/dev/null 2>&1; then
  echo "port 5432 is used by something else; stop and ask" >&2; exit 1
fi
if [[ ! -x $BIN/postgres ]]; then
  [[ ! -e /Applications/Postgres.app ]] || { echo "/Applications/Postgres.app exists without Versions/18; stop and ask" >&2; exit 1; }
  cd /tmp
  # Single-version (…-18.dmg) or multi-version (…-17-18-19.dmg) download that includes 18.
  URL=$(curl -fsSL https://api.github.com/repos/PostgresApp/PostgresApp/releases/latest \
    | grep -oE '"browser_download_url": *"[^"]*-18(-[0-9]+)*\.dmg"' | head -1 | sed 's/.*"\(https[^"]*\)"/\1/')
  [[ -n "$URL" ]] || { echo "no Postgres.app download with 18 in the latest release; stop and ask" >&2; exit 1; }
  echo "downloading $URL"
  curl -fsSL -o pgapp.dmg "$URL"
  MNT=$(hdiutil attach -nobrowse -readonly pgapp.dmg | awk -F'\t' '/\/Volumes\//{print $NF}')
  ditto "$MNT/Postgres.app" /Applications/Postgres.app
  hdiutil detach "$MNT" >/dev/null && rm pgapp.dmg
fi
$BIN/postgres --version
mkdir -p ~/apps/ccm-lab/logs
if [[ ! -f $DATA/PG_VERSION ]]; then
  $BIN/initdb -D "$DATA" --auth-local=trust --auth-host=scram-sha-256 -E UTF8 --locale=en_US.UTF-8
fi
if ! launchctl print "gui/$(id -u)/com.cdecker.ccm-pg" >/dev/null 2>&1; then
  cp ~/apps/ccm-lab/deploy/moonunitalpha/com.cdecker.ccm-pg.plist ~/Library/LaunchAgents/
  launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/com.cdecker.ccm-pg.plist
fi
for i in {1..15}; do $BIN/pg_isready -h 127.0.0.1 -q && break; sleep 1; done
[[ -s ~/apps/.ccm-db-password ]] || (umask 077; openssl rand -hex 24 > ~/apps/.ccm-db-password)
PW=$(cat ~/apps/.ccm-db-password)
$BIN/psql -h /tmp -d postgres -v ON_ERROR_STOP=1 -q <<SQL
DO \$\$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='ccm') THEN CREATE ROLE ccm LOGIN; END IF; END \$\$;
ALTER ROLE ccm PASSWORD '${PW}';
SQL
$BIN/psql -h /tmp -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='ccm_lab'" | grep -q 1 || $BIN/createdb -h /tmp -O ccm ccm_lab
PGPASSWORD=$PW $BIN/psql -h 127.0.0.1 -U ccm -d ccm_lab -tAc 'select current_user, version()'
