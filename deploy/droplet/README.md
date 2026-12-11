# CCM site on the DigitalOcean droplet

**Status:** the real lab since the cutover on 2026-12-11 (`https://lab.ccradio.site`); staff edit here. MoonUnitAlpha's
`ccm_lab` and `com.cdecker.ccm-pg` are kept as a fallback until 2026-12-25; its app, cron and backup agents are stopped.
Plan: `~/Projects/superpowers-docs/plans/2026-11-27-ccm-droplet-migration.md`.

## What runs where

```
Prometheus (Mac)                      DigitalOcean ccm-web-1 (159.203.79.90, nyc3)          Cloudflare
deploy/droplet/deploy.sh   rsync ──▶  /srv/ccm/app  ccm-web.service  next start            lab.ccradio.site
  clean copy of HEAD                  127.0.0.1:4177 ◀── cloudflared (outbound tunnel) ◀── HTTPS, CDN cache
  npm run build (8 GB heap)           Postgres 18 127.0.0.1:5432 (db ccm)                    R2: ccm-lab-media,
  ssh tunnel :15432 ──────────────▶   ccm-cron.timer (30 min) · ccm-backup.timer (2:30 AM)      ccm-lab-backups
```

- **Cost:** droplet Basic Regular 2 GB ($12/mo) + weekly backups ($2.40/mo) ≈ $173/yr. Cloudflare Free, R2 free tier.
  Budget: ~$250/yr.
- **Ports:** only SSH (22) is open (ufw). Next and Postgres listen on localhost; the public reaches the site only
  through the Cloudflare Tunnel `ccm-droplet` (Zero Trust → Networks → Tunnels), published app
  `lab.ccradio.site → http://localhost:4177` (Host header blank). ccradio.site's DNS is on Cloudflare (registration at name.com);
  Always Use HTTPS is on.
- **SSH:** `ssh ccm-droplet` (user `ccm`, deploys) and `ssh ccm-droplet-root` (root), key `~/.ssh/ccm_droplet`.
  `ccm` may only `systemctl stop|start|restart ccm-web.service` via sudo, and can read the journal.
- **Timezone:** America/Chicago (the lab was only ever tested on a Central-time host).

## First install (done 2026-11-27; repeat only for a new droplet)

1. Create the droplet: Ubuntu 24.04 x64, Basic/Regular 2 GB, weekly backups, SSH key `~/.ssh/ccm_droplet.pub`.
   Add `ccm-droplet` / `ccm-droplet-root` Host blocks to `~/.ssh/config` (with `IdentitiesOnly yes`).
2. `ssh ccm-droplet-root 'NEEDRESTART_MODE=a bash -s' < deploy/droplet/provision.sh` (idempotent): swap, ufw,
   `ccm` user, Node 22 (`/opt/node22`), Postgres 18 + db `ccm` (password `/home/ccm/.db-password`), cloudflared.
3. `deploy/droplet/make-env.sh` writes `/srv/ccm/app/.env.production` (droplet) and `.env.droplet.local` (Prometheus,
   git-ignored, DATABASE_URI via the tunnel port 15432) from MoonUnitAlpha's lab env. Values are never printed.
4. Data: `deploy/droplet/import-lab.sh` (refuses unless the droplet db is empty).
5. `deploy/droplet/deploy.sh`. The first run only uploads (no service yet), then
   `ssh ccm-droplet-root 'CCM_TIMERS=off bash /srv/ccm/app/deploy/droplet/install-units.sh'` (staging) or without
   `CCM_TIMERS=off` (production), then `deploy/droplet/deploy.sh` again.
6. Tunnel: create it in Zero Trust and run the install **in your own Terminal** (the token is a secret; keep it out of
   chat): `ssh ccm-droplet-root cloudflared service install <token>`. Then add the published application.

## Redeploy

Commit, then `deploy/droplet/deploy.sh`. It refuses a dirty tree, builds in `~/Library/Caches/ccm-droplet-build`, runs
`payload migrate` against the droplet DB through the SSH tunnel, stops the site, rsyncs, runs `npm ci --omit=dev` on the
droplet only when the lockfile changed (native packages such as sharp must be linux-x64), starts the site, and checks
`/lab-access`, `/admin/login` and `/api/pledge` all return 200. Expect ~1–2 min of downtime. The deployed commit is in
`/srv/ccm/app/DEPLOYED_COMMIT`.

Gotchas learned the hard way:
- rsync excludes must stay **anchored** (`/node_modules`). Turbopack's `.next/node_modules` holds symlinks the server
  needs (pino, pg, sharp, @aws-sdk…); an unanchored exclude drops them, and every Payload route returns 500.
- `/lab-access` alone proves nothing (it never loads Payload); keep the Payload routes in the health check.

## Cutover (staging → production)

1. Tell staff the lab is read-only for ~30 min.
2. Stop the MoonUnitAlpha lab app and jobs:
   `ssh moonunitalpha 'launchctl bootout gui/$(id -u)/com.cdecker.ccm-lab-cron; launchctl bootout gui/$(id -u)/com.cdecker.ccm-lab'`
3. Wipe the staging data: `ssh ccm-droplet-root 'systemctl stop ccm-web; sudo -u postgres dropdb ccm && sudo -u postgres createdb -O ccm ccm'`
4. Wait ≥20 s (MoonUnitAlpha's sshd locks out rapid reconnects), then `deploy/droplet/import-lab.sh`. The two count lists must match.
5. `deploy/droplet/deploy.sh`, then turn the jobs and backup on:
   `ssh ccm-droplet-root 'systemctl enable --now ccm-cron.timer ccm-backup.timer'`
6. Check: after 30 min `journalctl -u ccm-cron -n 12` shows every task 200; `systemctl start ccm-backup` writes
   `db/ccm-droplet-…dump` to R2. Then stop the lab's backup agent (`launchctl bootout …/com.cdecker.ccm-backup`) so the
   two hosts don't write same-named dumps.
7. Tell staff to use `https://lab.ccradio.site`. Keep MoonUnitAlpha's `com.cdecker.ccm-pg` and `ccm_lab` for 14 days as a fallback.

## Go live (catholiccommunityradio.org → droplet)

Prerequisites (done ahead, no visible change): the catholiccommunityradio.org zone is **Active** on Cloudflare with
every name.com record copied (Google MX/SPF/DKIM/DMARC, verifications, `mail`/`calendar`/`drive`/`sites` →
ghs.googlehosted.com), still pointing apex/www at eCatholic, and `PUBLIC_HOSTS=catholiccommunityradio.org,www.catholiccommunityradio.org`
is in the droplet's `.env.production` (requests with those Host headers skip the lab gate and noindex; see `src/proxy.ts`).
Pre-check on the droplet: `curl -sI -H 'Host: catholiccommunityradio.org' http://127.0.0.1:4177/ | grep -iE '^HTTP|robots'`
→ 200 and no X-Robots-Tag.

1. Cloudflare DNS: delete the apex `A` and the `www` CNAME (eCatholic). Zero Trust → Tunnels → `ccm-droplet` → add
   published applications `catholiccommunityradio.org` and `www.catholiccommunityradio.org` → `http://localhost:4177`.
   (Rollback: delete them and re-add the eCatholic records from the zone notes.)
2. Rules → Redirect Rules: `www.catholiccommunityradio.org/*` → `https://catholiccommunityradio.org/${1}` (301, keep query).
3. Set `SITE_URL` and `NEXT_PUBLIC_SITE_URL` to `https://catholiccommunityradio.org` in **both** the droplet's
   `/srv/ccm/app/.env.production` and Prometheus's `.env.droplet.local` (NEXT_PUBLIC_* is baked in at build), then
   `deploy/droplet/deploy.sh`.
4. Check: home page, `/robots.txt` (Allow + sitemap), `/sitemap.xml` uses the new domain, admin login, a Contact form
   email, an old eCatholic link (`/pages/<id>/<slug>` → 308). lab.ccradio.site keeps working, gated, on the same data.

 outbound SMTP on new accounts by default. A support ticket got it unblocked for this
account (2026-11-29), so Gmail (`smtp.gmail.com:587`, `src/lib/forms/plugin.ts`) works. A rebuilt or new droplet in the same
account should be fine; a new account needs the ticket again. Check with
`ssh ccm-droplet 'timeout 6 bash -c "</dev/tcp/smtp.gmail.com/587" && echo open'`.

## Seeding

Seeds run from Prometheus over the tunnel (the droplet has runtime packages only):

```
ssh -fN -L 15432:127.0.0.1:5432 ccm-droplet
cd ~/Library/Caches/ccm-droplet-build && NODE_ENV=production npx payload run src/seed/<x>.ts   # reads .env.production.local
deploy/droplet/deploy.sh   # a seed can't revalidate pages; redeploy so they pick it up
```

## Logs, status, restart

- Site: `ssh ccm-droplet 'journalctl -u ccm-web -f'`. Jobs: `journalctl -u ccm-cron -n 20`. Backup: `journalctl -u ccm-backup -n 5`.
- Restart: `ssh ccm-droplet 'sudo systemctl restart ccm-web.service'`. Timers: `systemctl list-timers 'ccm-*'`.
- Tunnel: `ssh ccm-droplet-root 'systemctl status cloudflared'` (expect 4 registered connections).

## Backups and restore

- Nightly: `ccm-backup.timer` → `deploy/droplet/backup-db.mjs` → R2 `ccm-lab-backups/db/ccm-droplet-<UTC>.dump`
  (14-day lifecycle rule). Whole-box: DigitalOcean weekly backups.
- Restore a dump: copy it to `/srv/ccm/backups/`, then
  `ssh ccm-droplet-root 'systemctl stop ccm-web'` and
  `ssh ccm-droplet 'pg_restore --clean --if-exists --no-owner --role=ccm -d "postgres://ccm:$(cat ~/.db-password)@127.0.0.1:5432/ccm" /srv/ccm/backups/<file>.dump'`,
  then start the site again.

## OS updates

unattended-upgrades installs security patches. Monthly: `ssh ccm-droplet-root 'apt update && NEEDRESTART_MODE=a apt -y upgrade; cat /var/run/reboot-required 2>/dev/null && reboot'`.
cloudflared updates come from Cloudflare's apt repo with the same command.
