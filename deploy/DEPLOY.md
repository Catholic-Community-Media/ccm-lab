# CCM lab on MoonUnitAlpha (until Netlify is back in December)

The lab runs on **MoonUnitAlpha** (macOS, Apple Silicon) at **http://10.10.2.249:4177**, reachable on the
Rectory network only. Netlify is locked out until December and staff don't need the lab before then.
R2 is unchanged. The database is **Postgres 18 on MoonUnitAlpha** (not Neon), see "Lab database" below.

MoonUnitAlpha facts:

- **launchd, not systemd.** Agents: `com.cdecker.ccm-lab` (server), `com.cdecker.ccm-lab-cron` (jobs every 30 min), `com.cdecker.ccm-pg` (Postgres) and `com.cdecker.ccm-backup` (nightly backup).
- SSH alias `moonunitalpha`, user `decker`. Homebrew isn't on PATH in non-interactive SSH; scripts prefix `/opt/homebrew/bin`.
- **Batch remote commands into one SSH session.** Rapid back-to-back connections trip sshd's penalty lockout
  (wait a few minutes if it happens; don't retry fast).
- Ports 4173–4176 belong to other services (Dashboard, WeatherStar, Ordo, Guest-room TV). The lab uses 4177.

## First install (once)

1. Install Node 22 as the official nodejs.org build in `~/apps/node22` (self-contained, links no Homebrew
   libraries), check the port, and create the app folder. **Don't `brew install node@22`**: on 2026-11-06 that
   upgraded the shared `simdjson` library and broke the host's default Node 26, which the Dashboard, WeatherStar,
   Ordo and Guest-room TV agents run on.
   ```
   ssh moonunitalpha 'set -e; cd /tmp; B=https://nodejs.org/dist/latest-v22.x
     L=$(curl -fsSL $B/SHASUMS256.txt | grep -E "darwin-arm64\.tar\.xz$"); F=${L##* }
     curl -fsSLO $B/$F && echo "${L%% *}  $F" | shasum -a 256 -c - &&
     mkdir -p ~/apps/node22 && tar -xJf $F -C ~/apps/node22 --strip-components 1 && rm $F
     ~/apps/node22/bin/node -v; lsof -nP -iTCP:4177 -sTCP:LISTEN || echo clear; mkdir -p ~/apps/ccm-lab/logs'
   ```
2. Secrets: copy the production values (from `.netlify/prod.env` on Prometheus) into
   `~/apps/ccm-lab/.env.production` on the host **without printing them**, add `COOKIE_SECURE=false`, and `chmod 600` it.
   It needs `DATABASE_URI` (Neon production, pooled), `PAYLOAD_SECRET`, `JOBS_SECRET`, `LAB_PASSCODE`, the `R2_*` keys,
   and optionally `RESEND_API_KEY` / `EMAIL_FROM`.
3. `deploy/deploy.sh` copies the code, runs `npm ci`, migrates, builds, and on the first run installs and loads both
   launch agents.
4. Verify from Prometheus: http://10.10.2.249:4177/ shows the lab gate, the passcode works, `/admin` login works
   over http, and after 30 minutes `logs/cron.log` shows `cron heartbeat: 200`.

## Lab database (Postgres 18 on MoonUnitAlpha)

Moved off Neon to stay inside Neon's free tier until the droplet (see the droplet migration plan).

- Binaries: Postgres.app's bundle, `/Applications/Postgres.app/Contents/Versions/18/bin`, run headless by launch agent
  `com.cdecker.ccm-pg` (127.0.0.1:5432, data `~/apps/pg18-data`, log `logs/pg.log`). Don't open the Postgres.app GUI,
  and never `brew install` Postgres here.
- Database `ccm_lab`, role `ccm` (password in `~/apps/.ccm-db-password`, 600); `.env.production` `DATABASE_URI` points at it.
  The host user has trust access over the socket: `psql -h /tmp ccm_lab`.
- Setup (idempotent): `ssh moonunitalpha 'zsh -s' < deploy/moonunitalpha/setup-pg.sh`. One-time Neon import:
  `deploy/moonunitalpha/import-neon.sh` (refuses if the lab is already off Neon or `ccm_lab` isn't empty).
- Backups: launch agent `com.cdecker.ccm-backup` runs `deploy/droplet/backup-db.mjs` at 2:30 AM → R2
  `ccm-lab-backups/db/` (14-day rule), log `logs/backup.log`. Restore: `pg_restore --clean --if-exists --no-owner --role=ccm -d ccm_lab <dump>`.

## Redeploy

Commit, then run `deploy/deploy.sh`. It refuses a dirty tree, and prints the deployed commit
(also in `~/apps/ccm-lab/DEPLOYED_COMMIT`).

## Seeding production

Run seeds on the host so secrets never leave it, then **redeploy**: a seed runs outside Next, so the pages built before it
keep the old data until the next build.

```
ssh moonunitalpha 'cd ~/apps/ccm-lab && export PATH=$HOME/apps/node22/bin:/usr/bin:/bin NODE_ENV=production && npx payload run src/seed/siteChrome.ts'
deploy/deploy.sh
```

`src/seed/networks.ts` seeds the EWTN and Ave Maria Radio networks (safe for production, upserts by slug); run it before `src/seed/shows.ts` (the e2e fixture show looks its network up by slug). `src/seed/shows.ts` seeds only real shows. The e2e suite also needs a fixture show (Called to Communion with a fake recent episode); on the dev/test DB only, run it with `SEED_E2E=1 npx payload run src/seed/shows.ts`. Never set `SEED_E2E` in production. Remote lab runs use `--workers=1` (chromium and webkit share one DB, and fixtures are time-windowed per project but still safest serialized).

The e2e suite also needs the test menu board (pages Our Story / Thank You / Draft Page, the Mass Readings link, columns About / Shows / Watch, one Quick Link). Run `npx payload run src/seed/systemPages.ts` and the shows seed above first, then on the dev/test DB only: `SEED_E2E=1 npx payload run src/seed/siteMenu.ts`. It overwrites the site menu tree and is safe to re-run. Never set `SEED_E2E` in production.

`src/seed/footer.ts` builds the site board's footer from the old Navigation footer columns (one-time; it does nothing once the footer has columns). Each old link becomes a built-in page, a page (by URL or old eCatholic alias), an existing Link card, or a new Link card. Redeploy afterwards so pages pick it up.

`src/seed/staff.ts` creates the General Staff and Volunteers sections and the current staff list (safe for production; it only adds sections and people that don't exist yet, by name). Run `src/seed/systemPages.ts` after deploying the staff directory so `/staff` appears in the board's tray.

`src/seed/systemPages.ts` creates the system-page rows (built-in routes and visible shows; later show changes sync automatically); run it, then `src/seed/siteMenu.ts` (Task 4). Both are safe to re-run.

Admin edits don't need this; they refresh the site straight away.

`importEwtn` runs from the same 30-minute cron; it imports once after 2:00 AM CT and retries every 30 min after a failure. On Netlify the function runs hourly 07:00–12:00 UTC (1/2–6/7 AM Central); early runs are no-ops until due, later ones retry a failure. The lab's launchd cron still calls it every 30 min, where that is free. To force a re-import: `npx payload run scripts/reset-ewtn-import.ts` on the host, then `deploy/cron.sh`.

## Site board saves

The site board refuses stale saves: `PUT /api/site-menu/tree` must send the `base` it was loaded from (the menu's `updatedAt`, or `"new"` if never saved) and answers 409 when it is out of date. Scripts that write the tree through the API must send `base`; seeds use the local API and are unaffected. Pages keep Payload's default document locking (`lockDocuments` on).

## Logs and restart

- Server: `~/apps/ccm-lab/logs/ccm-lab.{out,err}.log`. Jobs: `~/apps/ccm-lab/logs/cron.log` (each run logs `heartbeat`, `fetchEpisodes` and `importEwtn`).
- Restart: `ssh moonunitalpha 'launchctl kickstart -k gui/$(id -u)/com.cdecker.ccm-lab'`
- Status: `ssh moonunitalpha 'launchctl print gui/$(id -u)/com.cdecker.ccm-lab | head -20'`

## Rollback

`git checkout <sha>` then `deploy/deploy.sh` (a detached HEAD is fine; the tree must be clean). Migrations don't roll
back automatically. If a bad migration ran, use `npx payload migrate:down` against production deliberately.

## Local databases and migration dry runs (no Neon)

Dev uses Postgres 18 on Prometheus (`brew services start postgresql@18`, database `ccm_dev`, `.env`
`DATABASE_URI=postgres://localhost:5432/ccm_dev`). It stays push-mode: schema changes land the next time `next dev` starts.

Dry-run a new migration against a throwaway local copy of the lab data instead of a Neon branch (once the lab database
is on MoonUnitAlpha):

```
P=$(brew --prefix postgresql@18)/bin
ssh moonunitalpha 'export PATH=/Applications/Postgres.app/Contents/Versions/18/bin:/usr/bin:/bin; pg_dump -h /tmp -Fc --no-owner ccm_lab' > /tmp/lab.dump
$P/dropdb --if-exists ccm_migtest && $P/createdb ccm_migtest && $P/pg_restore --no-owner -d ccm_migtest /tmp/lab.dump
DATABASE_URI=postgres://localhost:5432/ccm_migtest NODE_ENV=production npx payload migrate
$P/dropdb ccm_migtest && rm /tmp/lab.dump
```

## Back to Netlify in December

1. `ssh moonunitalpha 'launchctl bootout gui/$(id -u)/com.cdecker.ccm-lab; launchctl bootout gui/$(id -u)/com.cdecker.ccm-lab-cron'`
2. Push `main`; Netlify's build runs migrations as before. Production data stays on Neon, so nothing moves.
3. `COOKIE_SECURE` is never set on Netlify (it stays https with Secure cookies).
4. `fetchEpisodes` and Netlify limits: on a first import or backfill the job can exceed Netlify's function limits (about 50 s for 100 episode creates; steady state is about 2.5 s). A Background Function that merely calls `/api/lab/cron` would still hit the synchronous endpoint's request timeout. So in December either run the job inside a Netlify Background Function (calling `payload.jobs` directly) or change the endpoint to queue the job and return immediately. The lab (launchd, no time limit) does the initial import, so production starts populated.
5. Scheduled functions for the tasks the lab's 30-minute cron runs today (each calls `/api/lab/cron?task=…` with the jobs secret; without them these silently stop on Netlify):
   - `formEmailRetry`: re-sends failed form emails (Forms, below).
   - `prayer`: each-new emails and the daily digest; at least every 30 minutes (Plan 10, below).
   - `events`: email retry, annual events reverting to Draft, 90-day submitted-file purge; every 30 minutes (Plan 11, below).
   - `news`: fetches news feeds; every 30 minutes (Plan 12).
   - cron-pledge: POST /api/lab/cron?task=pledge every 30 min (clears yesterday's pledge overrides).
6. After the switch, check each task logs a 200 once (Netlify function logs), as the lab's `cron.log` shows today.

## Plan 7b: page layouts

After deploying Plan 7b run `npx payload run src/seed/convertContent.ts` on the host, then redeploy. It prints converted / skipped / failed counts: pages listed as skipped have images, tables or embedded blocks in their old content and must be rebuilt by hand in the page editor; failed pages are listed with the error (re-running is safe, converted pages are left alone).

## Forms (Plan 3)

- The deploy runs the `forms` migration.
- Run `npx payload run src/seed/forms.ts` on the host, then redeploy (pages built before a seed don't see it). It creates the **Underwriting inquiry** and **General inquiry** forms and the Hidden pages `/underwriting` and `/contact`; re-running keeps what exists. The Contact page's office details are a snapshot of Site settings taken at seed time (a plain Text module staff can edit).
- Email: on the host run `scripts/set-smtp-env.sh ~/apps/ccm-lab/.env.production http://moonunitalpha.local:4177` (it prompts for the website@ app password), then restart `com.cdecker.ccm-lab`. Without it, form emails are logged and marked "not set up".
- Staff then add **Recipients** to both forms and place `/underwriting` and `/contact` on Menu & pages (and add any old eCatholic addresses as aliases on those pages). Until recipients are added, Home shows "has no recipients" under Needs attention.
- `deploy/cron.sh` now also runs `formEmailRetry`.
- **December carry-forward:** production on Netlify has no retry until a Netlify scheduled function (`cron-formEmailRetry`, calling `retryFormEmails`) is added; without it a failed form email is never re-sent.
- Before launch: send one real submission and check in Gmail that Reply all goes only to the recipients and **Reply to <name>** addresses the submitter.

## Plan 10 — prayer intentions

- The deploy runs the `prayer_intentions` migration.
- After deploying, run `npx payload run src/seed/prayer.ts` on the host (same env line as the forms seed). It creates the Hidden page `/prayer` (intro text plus the Prayer intentions module) and adds the `/ask-for-prayer` alias; re-running keeps what exists. If another page already owns `ask-for-prayer`, the seed prints the error and exits 1.
- Then place `/prayer` on Menu & pages, and fill **Prayer settings → Recipients**. Until recipients are added, no emails go out.
- `deploy/cron.sh` now also runs the `prayer` task (each-new emails and the daily digest). No manual copy is needed: `deploy.sh` rsyncs the whole repo, and the cron launch agent runs `deploy/cron.sh` straight from `~/apps/ccm-lab/deploy/`, so the next 30-minute tick uses it. The migration adds `prayer` to the jobs task-slug enums; without that the cron would fail every run.
- Email needs the same SMTP setup as Forms (`scripts/set-smtp-env.sh`). With **Pause all** on, or SMTP unset, nothing is sent.
- `SITE_URL` must be set in the host `.env.production` (the site argument of `scripts/set-smtp-env.sh`); without it the emails have no Approve button and nobody can approve intentions from them.
- The daily list goes out at the first 30-minute cron run after the set time, so a "5:00 AM" list arrives between 5:00 and 5:30.
- **December carry-forward:** production on Netlify needs a scheduled function calling `/api/lab/cron?task=prayer` (it must run at least every 30 minutes); until then no prayer emails go out there.

## Plan 11 — events calendar

- The deploy runs the `events_calendar` migration (tables `events`, `event_files`, `event_settings`; adds `events` to the jobs task-slug enums — without that the cron would fail every run).
- After deploying, run `npx payload run src/seed/systemPages.ts` on the host (same env line as the other seeds). It adds `/events` (list), `/calendar` (month) and `/events/submit` as **Hidden** system pages; place them on Menu & pages. `/events` is the on-air promo address — keep it.
- Fill **Events → Event submissions settings → Who gets submissions**. Until then submissions are saved as drafts but nobody is emailed (Home's Needs attention still counts them).
- `deploy/cron.sh` now also runs the `events` task: retries a failed submission email once, turns ended **Annual** events back into drafts that ask for next year's date, and deletes submitted files 90 days after their event ends.
- `/events.ics` (the subscribe feed) is **not** behind the lab passcode, so calendar apps can fetch it. It only carries published events. Everything else under `/events` and `/calendar` is gated as usual.
- Submitted images/flyers are stored in R2 under `event-files/` and are staff-only (served through Payload's access-checked file route). **Use this image** copies one into Photos & files.
- FullCalendar 6.1.22 standard (MIT) packages only. Premium isn't used; if it's ever wanted, the non-profit licence key `CC-Attribution-NonCommercial-NoDerivatives` needs no application (spec §2).
- Email uses the same SMTP setup and `SITE_URL` as Forms; without `SITE_URL` the email has no **Review the draft** button.
- **December carry-forward:** production on Netlify needs a scheduled function calling `/api/lab/cron?task=events` (every 30 minutes); until then annual events don't revert and failed submission emails aren't retried there.

## Plan 12 — news and Gospel reflections

- The deploy runs four migrations: `contributor_role` (the new **Contributor** role + `events.created_by`), `news` (sections, feeds, wire items, stories), `news_task` (adds `news` to the jobs task-slug enums — without it every cron run fails) and `news_reflections` (story type, reflection date, citation).
- After deploying, on the host (same env line as the other seeds): `npx payload run src/seed/news.ts` (6 sections, 9 partner feeds; safe to re-run, never overwrites edits) and `npx payload run src/seed/systemPages.ts` (adds `/news` and `/reflections` as **Hidden** system pages; place them on Menu & pages).
- `deploy/cron.sh` now also runs the `news` task every 30 minutes: fetches every enabled feed (all at once, 15 s timeout each), adds new stories to the Wire, drops Wire items older than 60 days (unless a CCM story was written from one or it's a current Top story). Check it with `grep news ~/apps/ccm-lab/logs/cron.log`.
- **Adding a feed:** News feeds → Create (admins). Feed address must be an `https://` RSS or Atom feed. Pick its section; optionally limit it with categories/keywords. The next cron run fills it; the feed's **Status** box shows the last success or error. A feed failing for over a day shows on admins' Home under Needs attention.
- The Diocese of Baton Rouge feed is behind Cloudflare bot protection (`HTTP 403 (blocked)`); we don't try to get around it. Its section stays hidden until it has stories.
- Feed stories are summary + link out only (never the article text); pictures are hot-linked from the partner. `/news/feed.xml` and `/reflections/feed.xml` (CCM's own stories) are **not** behind the lab passcode, like `/events.ics`.
- **December carry-forward:** a Netlify scheduled function for `/api/lab/cron?task=news` (listed under "Back to Netlify in December").

## Plan 13 — Today in the Church

- **Gate:** `src/data/LECTIONARY-PROVENANCE.md` must record the Lectionary data owner's OK for the public site before deploying. Without it, ship link-only: `echo '{}' > src/data/lectionary.json` and update the committed-export test.
- The deploy runs one migration, `local_observances` (the **Local feasts** collection, under News & events).
- After deploying, on the host (same env line as the other seeds), run two seeds:
  - `npx payload run src/seed/localObservances.ts` adds 4 starting feasts. It is safe to re-run and only adds missing names.
  - `npx payload run src/seed/systemPages.ts` adds `/today` as a **Hidden** system page. Place it on Menu & pages.
- There is no new cron task. The `heartbeat` now also refreshes `/today` and the `liturgy` cache tag, so the tile and the Today module turn over within 30 minutes of Central midnight.
- **Calendar:** romcal US calendar (`romcal@3.0.0-dev.140` + `@romcal/calendar.united-states`), computed in-process.
- **Citations:** from the committed `src/data/lectionary.json`, a one-time export of Ordo's Lectionary citations covering 2026-11-01 → 2030-12-31. Before 2031, re-run `npx tsx scripts/export-lectionary.ts` from a machine on the Rectory LAN. ccm-lab never calls Ordo or bible.usccb.org at runtime, and every day links to USCCB's readings page.
- `/api/liturgy/range` (the `/today` grid) is public like the rest of `/api`. It accepts at most 62 days and only years 1970–2100.
