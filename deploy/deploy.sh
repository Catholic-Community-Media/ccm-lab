#!/bin/zsh
# Deploy the CCM lab to MoonUnitAlpha (Rectory LAN, http://10.10.2.249:4177). Run from the repo on Prometheus.
# One rsync + ONE ssh session: rapid back-to-back SSH connections trip MoonUnitAlpha's sshd penalty lockout.
set -euo pipefail
# Braces matter: in zsh "$VAR:a…" applies the :a path modifier (it once turned the rsync target into a local path).
LAB_HOST="${CCM_LAB_HOST:-moonunitalpha}"
cd "$(dirname "$0")/.."

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Refusing to deploy a dirty working tree. Commit or stash first." >&2
  exit 1
fi
SHA=$(git rev-parse --short HEAD)
echo "Deploying $SHA to ${LAB_HOST}…"

rsync -a --delete --stats \
  --exclude node_modules --exclude .next --exclude '.env*' --exclude .netlify \
  --exclude test-results --exclude playwright-report --exclude logs --exclude .git --exclude .superpowers \
  ./ "${LAB_HOST}:apps/ccm-lab/"

ssh "${LAB_HOST}" "SHA=$SHA zsh -s" <<'REMOTE'
set -euo pipefail
# Official nodejs.org Node 22 in ~/apps/node22 (self-contained). Never brew-install a second node on this host:
# it upgrades shared dylibs and breaks the default node the other services use.
export PATH=$HOME/apps/node22/bin:/usr/bin:/bin:/usr/sbin:/sbin
cd ~/apps/ccm-lab
# Never let npm walk up to ~/package.json (npm ci there would reinstall the home folder's node_modules).
[[ -f package.json && -f package-lock.json ]] || { echo "code missing in ~/apps/ccm-lab (rsync failed?)" >&2; exit 1; }
mkdir -p logs
[[ -f .env.production ]] || { echo ".env.production missing (see deploy/DEPLOY.md)" >&2; exit 1; }
echo "$SHA" > DEPLOYED_COMMIT
npm ci --include=dev --no-audit --no-fund
# Replaces Netlify's `npm run ci`: apply migrations to the Neon production branch, then build.
NODE_ENV=production NODE_OPTIONS=--no-deprecation npx payload migrate
# Stop the server first: while running it writes its (old-format) data into .next/cache, which the new build
# would then read. Then build clean, so a seed or admin edit isn't masked by stale cached data.
launchctl bootout "gui/$(id -u)/com.cdecker.ccm-lab" 2>/dev/null || true
rm -rf .next
NODE_ENV=production npm run build
# Install/refresh the launch agents on first run; afterwards just restart the server.
for agent in com.cdecker.ccm-lab com.cdecker.ccm-lab-cron; do
  if ! launchctl print "gui/$(id -u)/$agent" >/dev/null 2>&1; then
    cp "deploy/$agent.plist" ~/Library/LaunchAgents/
    launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/$agent.plist
    echo "loaded $agent"
  fi
done
launchctl kickstart -k "gui/$(id -u)/com.cdecker.ccm-lab"
for i in {1..30}; do
  CODE=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4177/lab-access || true)
  [[ "$CODE" == 200 ]] && break
  sleep 2
done
echo "lab-access: $CODE"
[[ "$CODE" == 200 ]]
echo "Deployed $SHA"
REMOTE
