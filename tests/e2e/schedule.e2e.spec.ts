import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('Schedule page: 7 days from today, market switch, source colors, accessible', async ({ page }) => {
  await page.goto('/schedule')
  await expect(page.getByRole('heading', { level: 1, name: 'Schedule' })).toBeVisible()
  const days = page.locator('.sched__day')
  await expect(days).toHaveCount(7)
  await expect(days.first().getByRole('heading', { level: 2 })).toHaveText(/^Today · /)
  await expect(page.locator('.sched__item').first()).toBeVisible()
  await expect(page.getByRole('list', { name: 'Key' }).getByRole('listitem')).toHaveText(['EWTN', 'Local', 'Special programming'])
  await page.getByRole('navigation', { name: 'Market' }).getByRole('link', { name: /New Orleans/ }).click()
  await expect(page).toHaveURL(/market=nola/)
  await expect(page.getByRole('navigation', { name: 'Market' }).getByRole('link', { name: /New Orleans/ })).toHaveAttribute('aria-current', 'page')
  expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
})

test('weekday Wake Up! appears as a local slot', async ({ page }) => {
  await page.goto('/schedule?market=br')
  const local = page.locator('.sched__item[data-source="local"]', { hasText: 'Wake Up!' })
  expect(await local.count()).toBeGreaterThanOrEqual(5)
  await expect(local.first().locator('time')).toHaveText('7:00 AM')
  await expect(local.first().locator('.sched__chip', { hasText: 'Live' })).toBeVisible()
})

test('/api/schedule returns resolved JSON and rejects a bad market', async ({ request }) => {
  const ok = await request.get('/api/schedule?market=br')
  expect(ok.ok()).toBe(true)
  const body = await ok.json()
  expect(body.market).toBe('br')
  expect(Array.isArray(body.segments)).toBe(true)
  expect((await request.get('/api/schedule?market=xx')).status()).toBe(400)
})

function fixture(now: number, video: boolean) {
  const iso = (ms: number) => new Date(ms).toISOString()
  return {
    market: 'br',
    segments: [
      { start: iso(now - 30 * 60_000), end: iso(now + 30 * 60_000), title: 'Wake Up!', source: 'local', video, pledgeSegment: false, showSlug: 'wake-up' },
      { start: iso(now + 30 * 60_000), end: iso(now + 90 * 60_000), title: 'Catholic Connection', source: 'ewtn', airing: 'live', video: false, pledgeSegment: false },
    ],
  }
}

test('player and Listen show On now / Up next from the schedule', async ({ page }) => {
  // Fix the browser clock at noon Chicago so "Up next" is always still today (no 23:30 flake).
  const noon = Date.parse('2026-11-10T18:00:00Z')
  await page.clock.setFixedTime(noon)
  await page.route('**/api/schedule?**', (r) => r.fulfill({ json: fixture(noon, false) }))
  await page.goto('/listen')
  await expect(page.getByTestId('on-now').first()).toHaveText(/^Live · until \d{1,2}:\d{2} (AM|PM)$/)
  await expect(page.locator('section.player .player__title--static')).toHaveText('Wake Up!')
  const today = page.getByRole('region', { name: /^Today on / })
  await expect(today.getByText('Catholic Connection')).toBeVisible()
  await expect(today.getByText('Up next')).toBeVisible()
  await expect(today.locator('.sched__chip', { hasText: 'Live' })).toHaveCount(1)
})

test('Watch loads the Lightcast live player directly while Wake Up! is live, facade otherwise', async ({ page }) => {
  await page.route('**/api/schedule?**', (r) => r.fulfill({ json: fixture(Date.now(), true) }))
  await page.goto('/watch')
  await expect(page.locator('iframe[src*="player.php?id=53390"]')).toHaveCount(1)
  await expect(page.getByRole('region', { name: 'Wake Up! live' })).toContainText('On the air now')

  await page.unroute('**/api/schedule?**')
  await page.route('**/api/schedule?**', (r) => r.fulfill({ json: fixture(Date.now(), false) }))
  await page.reload()
  await expect(page.getByRole('button', { name: /Watch Wake Up! live/ })).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
})

test('the schedule is fetched once per market and refreshed every 15 minutes, not on every clock tick', async ({ page }) => {
  const noon = Date.parse('2026-11-10T18:00:00Z')
  await page.clock.install({ time: noon })
  const calls: string[] = []
  await page.route('**/api/schedule?**', (r) => {
    calls.push(new URL(r.request().url()).searchParams.get('market') ?? '')
    return r.fulfill({ json: fixture(noon, false) })
  })
  await page.goto('/listen') // player bar + Today on the air both subscribe to the same market
  await expect(page.getByTestId('on-now').first()).toHaveText(/^Live · until /)
  expect(calls).toEqual(['br'])
  await page.clock.runFor(5 * 60_000) // ten 30 s re-renders
  expect(calls).toEqual(['br'])
  await page.clock.runFor(11 * 60_000) // past the 15-minute refresh
  await expect.poll(() => calls.length).toBe(2)
})
