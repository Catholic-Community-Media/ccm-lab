import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, baseURL }) => {
  await addLabCookie(context, baseURL)
})

test('listen page lists frequencies and offers a basic player', async ({ page }) => {
  await page.goto('/listen')
  await expect(page.getByRole('heading', { name: 'Listen Live' })).toBeVisible()
  await expect(page.getByRole('main').getByText('WPYR 1380 AM')).toBeVisible()
  await page.getByText('Having trouble? Use the basic player').click()
  await expect(page.locator('audio[controls]').first()).toBeVisible()
})

test('pop-out page renders a full player without site chrome', async ({ page }) => {
  await page.goto('/player')
  await expect(page.getByRole('button', { name: 'Play live radio' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
})

test('listen page has a large on-page player with a market switch', async ({ page }) => {
  await page.goto('/listen')
  const hero = page.getByRole('region', { name: 'Listen live' })
  await expect(hero.getByRole('button', { name: 'Play live radio' })).toBeVisible()
  const box = await hero.getByRole('button', { name: 'Play live radio' }).boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(56)
  await hero.getByRole('radio', { name: 'New Orleans' }).check()
  await expect(page.getByRole('region', { name: 'Radio player' })).toContainText('New Orleans')
})

test('basic player has one source per market and a working backup link', async ({ page }) => {
  await page.goto('/listen')
  await page.getByText('Having trouble? Use the basic player').click()
  const audios = page.locator('details audio[controls]')
  await expect(audios).toHaveCount(2)
  for (let i = 0; i < 2; i++) await expect(audios.nth(i)).toHaveAttribute('src', /^https:\/\//)
  await expect(page.getByRole('link', { name: /StreamGuys player/ })).toHaveAttribute('href', /^https:\/\//)
})

test('pop-out player shows the full title without the market selector covering it', async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 600 })
  // A long program title is the realistic worst case for the title/selector overlap.
  const now = Date.now()
  const iso = (ms: number) => new Date(ms).toISOString()
  await page.route('**/api/schedule?**', (r) =>
    r.fulfill({ json: { market: 'br', segments: [{ start: iso(now - 600_000), end: iso(now + 3_600_000), title: 'The Son Rise Morning Show', source: 'ewtn', airing: 'live', video: false, pledgeSegment: false }] } }),
  )
  await page.goto('/player')
  const title = page.locator('.player__title')
  await expect(title).toHaveText('The Son Rise Morning Show')
  const t = (await title.boundingBox())!
  const m = (await page.getByRole('group', { name: 'Station' }).boundingBox())!
  const overlaps = t.x < m.x + m.width && m.x < t.x + t.width && t.y < m.y + m.height && m.y < t.y + t.height
  expect(overlaps).toBe(false)
  expect(t.width).toBeGreaterThan(100)
})
