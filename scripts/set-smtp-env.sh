#!/bin/zsh
# Writes the website@ SMTP settings into an env file without echoing the app password.
# Usage: scripts/set-smtp-env.sh [.env|~/apps/ccm-lab/.env.production] [site-url]
set -eu
FILE="${1:-.env}"
SITE="${2:-}"
[[ -f "$FILE" ]] || { echo "No $FILE" >&2; exit 1; }
printf 'App password for website@catholiccommunityradio.org (input hidden): '
read -rs PASS; echo
PASS="${PASS// /}"   # Google shows it in groups of four
[[ ${#PASS} -eq 16 ]] || { echo "Expected 16 characters, got ${#PASS}" >&2; exit 1; }
TMP=$(mktemp "$FILE.XXXXXX")
trap 'rm -f "$TMP" "$TMP.2"' EXIT
grep -vE '^(SMTP_USER|SMTP_PASS|EMAIL_FROM|RESEND_API_KEY)=' "$FILE" > "$TMP" || true
{
  echo 'SMTP_USER=website@catholiccommunityradio.org'
  echo "SMTP_PASS=$PASS"
  echo 'EMAIL_FROM="CCM Website <website@catholiccommunityradio.org>"'
} >> "$TMP"
if [[ -n "$SITE" ]]; then grep -v '^SITE_URL=' "$TMP" > "$TMP.2" && mv "$TMP.2" "$TMP"; echo "SITE_URL=$SITE" >> "$TMP"; fi
mv "$TMP" "$FILE"; chmod 600 "$FILE"
echo "Updated $FILE (SMTP_USER, SMTP_PASS, EMAIL_FROM${SITE:+, SITE_URL}). Restart the app to use it."
