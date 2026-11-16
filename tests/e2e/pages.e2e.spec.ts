import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

// Needs the test board: SEED_E2E=1 npx payload run src/seed/siteMenu.ts (see deploy/DEPLOY.md).
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('a page renders with heading, content and head tags', async ({ page }) => {
  const me = page.waitForResponse((r) => r.url().includes('/api/users/me'))
  await page.goto('/our-story')
  await expect(page.getByRole('heading', { level: 1, name: 'Our Story' })).toBeVisible()
  await expect(page.getByText('We began in 1999.')).toBeVisible()
  await expect(page.locator('meta[name="ccm-test"]')).toHaveAttribute('content', 'yes')
  // Signed out: the browser-side staff check has answered, and the link is still absent.
  await me
  await expect(page.getByRole('link', { name: 'Edit this page' })).toHaveCount(0)
})

test('a page built from modules renders its Text and Buttons', async ({ page }) => {
  await page.goto('/our-story')
  await expect(page.getByText('We began in 1999.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Listen live' })).toHaveAttribute('href', '/listen')
})

test('aliases redirect permanently; old eCatholic style paths too', async ({ context }) => {
  const r = await context.request.get('/story', { maxRedirects: 0 })
  expect(r.status()).toBe(308)
  expect(r.headers()['location']).toMatch(/\/our-story$/)
})

test('old eCatholic paths redirect to the page', async ({ context }) => {
  const r = await context.request.get('/pages/123/our-story', { maxRedirects: 0 })
  expect(r.status()).toBe(308)
  expect(r.headers()['location']).toMatch(/\/our-story$/)
})

test('hidden page is reachable but noindex; off page is 404', async ({ page, context }) => {
  await page.goto('/thank-you')
  await expect(page.getByRole('heading', { name: 'Thank You' })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  expect((await context.request.get('/draft-page')).status()).toBe(404)
  expect((await context.request.get('/no-such-page/at-all')).status()).toBe(404)
})

test('sitemap lists in-menu pages only', async ({ context }) => {
  const xml = await (await context.request.get('/sitemap.xml')).text()
  expect(xml).toContain('/our-story')
  expect(xml).not.toContain('/thank-you')
  expect(xml).not.toContain('/draft-page')
})

test('built-in routes still win over the catch-all', async ({ page }) => {
  await page.goto('/listen')
  await expect(page).toHaveURL(/\/listen$/)
  await page.goto('/shows')
  await expect(page).toHaveURL(/\/shows$/)
})

test('a malformed percent-escape is a client error, not a crash', async ({ context }) => {
  // Next.js itself answers 400 before our route runs; the routes also guard decodeURIComponent and answer 404.
  expect([400, 404]).toContain((await context.request.get('/%E0%A4%A')).status())
  expect([400, 404]).toContain((await context.request.get('/secure/%E0%A4%A')).status())
})

test('People shows the staff directory; Side navigation lists the parent and its In menu children', async ({ page }) => {
  await page.goto('/our-story')
  await expect(page.getByText('David Dawson')).toBeVisible()
  await page.goto('/thank-you')
  const nav = page.getByRole('navigation', { name: 'In this section' })
  await expect(nav.getByRole('link', { name: 'Our Story' })).toBeVisible()
})

test('a Latest videos module shows the newest playlist videos as click-to-play cards', async ({ page }) => {
  await page.goto('/our-story')
  const grid = page.locator('.blk-videos__grid')
  await expect(grid.locator('li')).toHaveCount(3)
  await expect(grid.locator('.blk-videos__title').first()).toContainText('Wake Up!')
  await expect(page.getByRole('link', { name: /More on YouTube/ })).toHaveAttribute('href', /youtube\.com\/playlist\?list=PLccmE2Efixture0000/)
  await grid.locator('.embed__facade').first().click()
  await expect(grid.locator('iframe').first()).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/[\w-]{11}\?autoplay=1/)
})

test('a Donate module opens the Zeffy form in a dialog; Esc closes it', async ({ page }) => {
  await page.route('**/zeffy.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }))
  await page.goto('/our-story')
  await page.getByRole('button', { name: 'Give now' }).click()
  const dialog = page.locator('dialog.blk-donate__dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('iframe')).toHaveAttribute('src', 'https://www.zeffy.com/embed/donation-form/test-form')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('staff lists fit a phone: no sideways scroll on /staff or a page with a People module', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const url of ['/staff', '/our-story']) {
    await page.goto(url)
    await expect(page.locator('.staff__person').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(390)
  }
})
