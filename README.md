# CCM Lab

Catholic Community Media website lab: Next.js + Payload 3 CMS, Postgres 18, Cloudflare R2 media storage. Hosted on a DigitalOcean droplet behind a Cloudflare Tunnel (`https://lab.ccradio.site`); built on Prometheus and uploaded.

## Local setup

```bash
nvm use
npm ci
cp .env.example .env   # then fill in the values
brew install postgresql@18 && brew services start postgresql@18 && "$(brew --prefix postgresql@18)/bin/createdb" ccm_dev
```

Dev uses local Postgres (`DATABASE_URI=postgres://localhost:5432/ccm_dev`); the schema is pushed on `next dev` start.

## Scripts

- `npm run dev` - start the dev server (http://localhost:3000, admin at /admin)
- `npm run test:unit` - Vitest unit tests
- `npm run test:e2e` - Playwright end-to-end tests

## Docs

Specs and plans live in `~/Projects/superpowers-docs`.

## Design system

- Tokens: `src/styles/tokens.css`, copied from the chosen Signal mockup (`public/design/c-signal`, see `docs/design/decision.md`). Base styles and utilities: `src/styles/base.css`. Fonts (Barlow + Nunito Sans): `src/styles/fonts.ts`.
- The token contract is `src/styles/tokenContract.ts`. `tests/unit/tokens.test.ts` checks every contract token exists, every contrast pair passes, and the brand text rule holds.
- Brand text rule: white text only on navy or red; dark ink text only on sky, gold, blue or green. Liturgical colors are the one exception (see `docs/design/decision.md`).
- The three direction mockups stay at `/design/` (behind the lab gate). The horizontal logo SVGs in `public/brand/` were exported from Penpot ("Website 2027").

## Testing

- `npm run test:unit` (Vitest) and `npm run test:e2e` (Playwright).
- Playwright reuses a running dev server, so stop yours before `npm run test:e2e`, or the `LAB_PASSCODE=test-pass` override is ignored.
- Projects: chromium and webkit (desktop), mobile-chrome and mobile-safari (files named `*.mobile.e2e.spec.ts`).

## Hosting

- **Droplet** (DigitalOcean, `ccm-web-1`): `https://lab.ccradio.site` via Cloudflare Tunnel. Deploy with `deploy/droplet/deploy.sh`; setup, backups, restore and cutover in [`deploy/droplet/README.md`](deploy/droplet/README.md). Staging until the cutover.
- **MoonUnitAlpha lab** (until the cutover): http://10.10.2.249:4177 (Rectory network only), Postgres 18 on the host. Deploy with `deploy/deploy.sh`; see [`deploy/DEPLOY.md`](deploy/DEPLOY.md).
