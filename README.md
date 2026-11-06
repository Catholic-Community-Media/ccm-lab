# CCM Lab

Catholic Community Media website lab: Next.js + Payload 3 CMS, Neon Postgres, Cloudflare R2 media storage, deployed on Netlify.

## Local setup

```bash
nvm use
npm ci
cp .env.example .env   # then fill in the values
```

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

## Lab host (until December)

The lab runs on MoonUnitAlpha at http://10.10.2.249:4177 (Rectory network only) while Netlify is locked out. Deploy with `deploy/deploy.sh`; first install, logs, rollback and the move back to Netlify are in [`deploy/DEPLOY.md`](deploy/DEPLOY.md).
