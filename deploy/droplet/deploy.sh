#!/bin/zsh
# Build the CCM site on Prometheus and upload it to the droplet. The 2 GB droplet can't build (`npm run build`
# gives Node an 8 GB heap). Builds from a clean copy of HEAD; migrations and build-time prerendering reach the
# droplet's Postgres through an SSH tunnel (Postgres is never exposed). Run from the repo: deploy/droplet/deploy.sh
set -euo pipefail
HOST="${CCM_DROPLET_HOST:-ccm-droplet}"
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
BUILD="${CCM_BUILD_DIR:-$HOME/Library/Caches/ccm-droplet-build}"
ENV_FILE="$REPO/.env.droplet.local"
cd "$REPO"

[[ -z "$(git status --porcelain)" ]] || { echo "Refusing to deploy a dirty working tree. Commit or stash first." >&2; exit 1; }
[[ -f "$ENV_FILE" ]] || { echo "$ENV_FILE missing (see deploy/droplet/README.md)" >&2; exit 1; }
SHA=$(git rev-parse --short HEAD)
echo "Building $SHA in $BUILD…"

# 1. Clean copy of HEAD. node_modules is kept between deploys and reinstalled only when the lockfile changes.
mkdir -p "$BUILD"
find "$BUILD" -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .lock-hash -exec rm -rf {} +
git archive HEAD | tar -x -C "$BUILD"
# Build-time env: same as the server's, except DATABASE_URI points at the tunnel (127.0.0.1:15432).
cp "$ENV_FILE" "$BUILD/.env.production.local"
echo "$SHA" > "$BUILD/DEPLOYED_COMMIT"
cd "$BUILD"
LOCK=$(shasum -a 256 package-lock.json | cut -d' ' -f1)
if [[ ! -d node_modules || "$(cat .lock-hash 2>/dev/null)" != "$LOCK" ]]; then
  npm ci --include=dev --no-audit --no-fund
  echo "$LOCK" > .lock-hash
fi

# 2. Tunnel to the droplet's Postgres for the length of the build.
SOCK="$(mktemp -u /tmp/ccm-tunnel.XXXXXX)"
ssh -f -N -M -S "$SOCK" -o ExitOnForwardFailure=yes -L 15432:127.0.0.1:5432 "$HOST"
trap 'ssh -S "$SOCK" -O exit "$HOST" >/dev/null 2>&1 || true' EXIT
NODE_ENV=production NODE_OPTIONS=--no-deprecation npx payload migrate
rm -rf .next
NODE_ENV=production npm run build

# 3. Upload. Stop the server first: while running it writes old-format data into .next/cache.
#    Never upload .env* (the build copy's .env.production.local points at the tunnel port).
# (First deploy: the units aren't installed yet, so there is nothing to stop.)
ssh "$HOST" 'if systemctl cat ccm-web.service >/dev/null 2>&1; then sudo systemctl stop ccm-web.service; fi'
# Excludes are anchored (/…): Turbopack's .next/node_modules holds symlinks the server needs (pino, pg, graphql…).
rsync -a --delete --stats \
  --exclude /node_modules --exclude '/.env*' --exclude /.lock-hash --exclude /.next/cache \
  --exclude /tests --exclude /logs --exclude /.superpowers \
  ./ "$HOST:/srv/ccm/app/"

# 4. Install linux-x64 runtime packages (sharp etc.) only when the lockfile changed, then start + health check.
ssh "$HOST" "LOCK=$LOCK bash -s" <<'REMOTE'
set -euo pipefail
export PATH=/opt/node22/bin:/usr/bin:/bin
cd /srv/ccm/app
[[ -f .env.production ]] || { echo ".env.production missing on the droplet (see deploy/droplet/README.md)" >&2; exit 1; }
if [[ ! -d node_modules || "$(cat .lock-hash 2>/dev/null)" != "$LOCK" ]]; then
  npm ci --omit=dev --no-audit --no-fund
  echo "$LOCK" > .lock-hash
fi
rm -rf .next/cache
if ! systemctl cat ccm-web.service >/dev/null 2>&1; then
  echo "Uploaded $(cat DEPLOYED_COMMIT). First deploy: install the units as root (deploy/droplet/install-units.sh), then deploy again."
  exit 0
fi
sudo systemctl start ccm-web.service
for i in {1..30}; do
  CODE=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4177/lab-access || true)
  [[ "$CODE" == 200 ]] && break
  sleep 2
done
echo "lab-access: $CODE"
[[ "$CODE" == 200 ]]
# /lab-access never loads Payload; these do (admin + DB), so a broken build can't pass.
for P in /admin/login /api/pledge; do
  C=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:4177$P" || true)
  echo "$P: $C"
  [[ "$C" == 200 ]] || { journalctl -u ccm-web -n 20 --no-pager >&2 || true; exit 1; }
done
echo "Deployed $(cat DEPLOYED_COMMIT)"
REMOTE
