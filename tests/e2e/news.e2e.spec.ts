import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'
test.use({ viewport: { width: 1280, height: 900 } })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('front page: lead, secondary and section rows; feed stories open the source in a new tab', async ({ page }) => {
  await page.goto('/news')
  await expect(page.getByRole('heading', { level: 1, name: 'News' })).toBeVisible()
  await expect(page.locator('.news-card--lead')).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 2, name: 'Vatican & World' })).toBeVisible()
  const ext = page.locator('.news-card a[target="_blank"]').first()
  await expect(ext).toHaveAttribute('rel', /noopener/)
  await expect(page.getByRole('heading', { level: 2, name: 'Baton Rouge' })).toHaveCount(0) // blocked feed → empty section hidden
  const r = await new AxeBuilder({ page }).analyze()
  expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
})

test('section page and CCM feed', async ({ page, request }) => {
  await page.goto('/news/vatican-world')
  await expect(page.locator('.news-card').first()).toBeVisible()
  const feed = await request.get('/news/feed.xml')
  expect(feed.status()).toBe(200)
  expect(feed.headers()['content-type']).toMatch(/rss\+xml/)
})

test('reflections blog page loads and its feed is RSS', async ({ page, request }) => {
  await page.goto('/reflections')
  await expect(page.getByRole('heading', { level: 1, name: 'Gospel Reflections' })).toBeVisible()
  expect((await request.get('/reflections/feed.xml')).headers()['content-type']).toMatch(/rss\+xml/)
})

test('Home shows Latest news linking to /news', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: /More news/ })).toHaveAttribute('href', '/news')
})
