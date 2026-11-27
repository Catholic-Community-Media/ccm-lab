#!/usr/bin/env bash
# Scheduled jobs for the MoonUnitAlpha lab (same calls as netlify/functions/cron-*.mts).
# Run by launchd every 30 minutes; exits non-zero if any task isn't 2xx so failures show in logs/cron.log.
set -u
APP="${CCM_LAB_DIR:-$HOME/apps/ccm-lab}"
SECRET=$(grep -E '^JOBS_SECRET=' "$APP/.env.production" | head -1 | cut -d= -f2- | tr -d '"'"'")
if [[ -z "$SECRET" ]]; then
  echo "$(date '+%F %T') cron: JOBS_SECRET missing from .env.production" >&2
  exit 1
fi
FAIL=0
for TASK in heartbeat fetchEpisodes importEwtn formEmailRetry purgeFormResponses prayer events news pledge; do
  CODE=$(curl -sS -m 120 -o /tmp/ccm-lab-cron.out -w '%{http_code}' -X POST \
    -H "authorization: Bearer $SECRET" "http://127.0.0.1:4177/api/lab/cron?task=$TASK")
  echo "$(date '+%F %T') cron $TASK: $CODE $(head -c 200 /tmp/ccm-lab-cron.out)"
  [[ "$CODE" == 2* ]] || FAIL=1
done
exit $FAIL
