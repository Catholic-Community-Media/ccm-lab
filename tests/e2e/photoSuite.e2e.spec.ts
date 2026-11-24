import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import sharp from 'sharp'
import { addLabCookie } from './helpers'

// Plan 16 lab checks (public, no login). Editor checks are manual (the lab e2e admin password isn't stored).
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))
const LONG = 'public, max-age=86400, s-maxage=604800, immutable'

async function newestStory(page: import('@playwright/test').Page) {
  await page.goto('/news/from-ccm')
  const card = page.locator('.news-card--ccm').filter({ has: page.locator('a[href^="/news/"]') }).first()
  const src = (await card.locator('.news-card__media img').getAttribute('src'))!
  const href = (await card.locator('a[href^="/news/"]').first().getAttribute('href'))!
  return { src, href, id: Number(src.match(/\/api\/news-image\/(\d+)\//)![1]) }
}

test('cards use the Wide shape, served as a long-cached JPEG', async ({ page, request }) => {
  const { src } = await newestStory(page)
  expect(src).toMatch(/\/api\/news-image\/\d+\/wide\?v=/)
  const r = await request.get(src)
  expect(r.status()).toBe(200)
  expect(r.headers()['content-type']).toBe('image/jpeg')
  expect(r.headers()['cache-control']).toBe(LONG)
  const meta = await sharp(await r.body()).metadata()
  expect([meta.width, meta.height]).toEqual([1600, 900])
})

test('story page og:image is the graphics version (Social or Wide)', async ({ page, request }) => {
  const { href } = await newestStory(page)
  await page.goto(href)
  const og = (await page.locator('meta[property="og:image"]').first().getAttribute('content'))!
  expect(og).toMatch(/\/(social|wide)\?v=[\d-]+&g=1$/)
  const r = await request.get(new URL(og).pathname + new URL(og).search)
  const meta = await sharp(await r.body()).metadata()
  expect(['1200x630', '1600x900']).toContain(`${meta.width}x${meta.height}`)
})

test('a shape that is off falls back with a short cache; unknown shapes 404', async ({ page, request }) => {
  const { id } = await newestStory(page)
  const r = await request.get(`/api/news-image/${id}/vertical?v=x`)
  expect(r.status()).toBe(200)
  expect(r.headers()['cache-control']).toBe('public, max-age=300')
  expect((await request.get(`/api/news-image/${id}/banner?v=x`)).status()).toBe(404)
  expect((await request.get('/api/news-image/999999/wide?v=x')).status()).toBe(404)
})

test('Share opens the menu where there is no share sheet; Copy link confirms', async ({ page, context, browserName }) => {
  const { href } = await newestStory(page)
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }) })
  await page.goto(href)
  await page.getByRole('button', { name: 'Share' }).first().click()
  await expect(page.getByRole('menuitem', { name: 'Facebook' })).toHaveAttribute('href', /facebook\.com\/sharer/)
  await page.getByRole('menuitem', { name: 'Copy link' }).click()
  await expect(page.getByRole('menuitem', { name: 'Link copied' })).toBeVisible()
})

test('story page: no serious axe issues; no sideways scroll at 390 px', async ({ page }) => {
  const { href } = await newestStory(page)
  await page.goto(href)
  const r = await new AxeBuilder({ page }).analyze()
  expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
