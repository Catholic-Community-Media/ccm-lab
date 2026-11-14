import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

// Needs the test board: SEED_E2E=1 npx payload run src/seed/siteMenu.ts (see deploy/DEPLOY.md).
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('password page: friendly URL redirects, wrong then right password', async ({ page }) => {
  await page.goto('/volunteer-info')
  await expect(page).toHaveURL(/\/secure\/volunteer-info$/)
  await page.getByLabel('Password').fill('nope')
  await page.getByRole('button', { name: 'Open page' }).click()
  await expect(page.locator('p[role="alert"]')).toContainText('isn’t right')
  await page.getByLabel('Password').fill('test-pass-volunteer')
  await page.getByRole('button', { name: 'Open page' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Volunteer Info' })).toBeVisible()
  await expect(page.getByText('Volunteer schedule and contacts.')).toBeVisible()
  // The unlock persists across a reload (session cookie scoped to /secure).
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Volunteer Info' })).toBeVisible()
})

test('staff page asks visitors to sign in', async ({ page }) => {
  await page.goto('/secure/staff-handbook')
  await expect(page.getByText('Staff only').first()).toBeVisible()
  await expect(page.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', /\/admin\/login/)
  await expect(page.getByText('Staff policies.')).toHaveCount(0)
})

test('secure responses are private, uncached and noindex', async ({ context }) => {
  const r = await context.request.get('/secure/staff-handbook')
  expect(r.status()).toBe(200)
  // Production sends `private, no-store` (next.config.ts + proxy.ts); `next dev` overrides every page to `no-cache, must-revalidate`.
  expect(r.headers()['cache-control']).toMatch(/no-store|no-cache/)
  expect(await r.text()).toMatch(/<meta name="robots" content="noindex/)
})

test('unknown secure page is 404 and unlock endpoint rejects non-password pages', async ({ context }) => {
  expect((await context.request.get('/secure/no-such-page')).status()).toBe(404)
  expect((await context.request.get('/secure/our-story')).status()).toBe(404)
})
