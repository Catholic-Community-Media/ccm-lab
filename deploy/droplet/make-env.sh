#!/bin/zsh
# Create the droplet's env files from the lab's production env on MoonUnitAlpha. Values never print and never touch
# disk on Prometheus except the git-ignored .env.droplet.local (mode 600). Re-run to refresh (overwrites both).
#   deploy/droplet/make-env.sh   (run from the repo on Prometheus)
set -euo pipefail
HOST="${CCM_DROPLET_HOST:-ccm-droplet}"
SITE="${CCM_SITE_URL:-https://lab.ccradio.site}"
cd "$(dirname "$0")/../.."
git check-ignore -q .env.droplet.local || { echo ".env.droplet.local is not git-ignored; refusing" >&2; exit 1; }

# Everything except the values that differ on the droplet. COOKIE_SECURE is dropped: HTTPS via Cloudflare → Secure cookies.
BASE=$(ssh moonunitalpha 'cat ~/apps/ccm-lab/.env.production' | grep -vE '^(DATABASE_URI|COOKIE_SECURE|SITE_URL|NEXT_PUBLIC_SITE_URL)=')
PW=$(ssh "$HOST" 'cat ~/.db-password')
[[ -n "$BASE" && -n "$PW" ]] || { echo "could not read the lab env or the droplet DB password" >&2; exit 1; }

COMMON="$BASE
SITE_URL=$SITE
NEXT_PUBLIC_SITE_URL=$SITE"

printf '%s\nDATABASE_URI=postgres://ccm:%s@127.0.0.1:5432/ccm\n' "$COMMON" "$PW" \
  | ssh "$HOST" 'umask 077; cat > /srv/ccm/app/.env.production && chmod 600 /srv/ccm/app/.env.production'
(umask 077; printf '%s\nDATABASE_URI=postgres://ccm:%s@127.0.0.1:15432/ccm\n' "$COMMON" "$PW" > .env.droplet.local)

echo "droplet /srv/ccm/app/.env.production: $(ssh "$HOST" 'stat -c %a /srv/ccm/app/.env.production; grep -oE "^[A-Z_0-9]+=" /srv/ccm/app/.env.production | tr -d = | tr "\n" " "')"
echo "local .env.droplet.local: $(stat -f %Lp .env.droplet.local) $(grep -oE '^[A-Z_0-9]+=' .env.droplet.local | tr -d = | tr '\n' ' ')"
