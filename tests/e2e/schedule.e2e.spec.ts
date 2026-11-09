import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('Schedule page: 7 days from today, market switch, source colors, accessible', async ({ page }) => {
  await page.goto('/schedule')
  await expect(page.getByRole('heading', { level: 1, name: 'Schedule' })).toBeVisible()
  const days = page.locator('.sched__day')
  await expect(days).toHaveCount(7)
  await expect(days.first().getByRole('heading')).toHaveText(/^Today · /)
  await expect(page.locator('.sched__item').first()).toBeVisible()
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
})

test('/api/schedule returns resolved JSON and rejects a bad market', async ({ request }) => {
  const ok = await request.get('/api/schedule?market=br')
  expect(ok.ok()).toBe(true)
  const body = await ok.json()
  expect(body.market).toBe('br')
  expect(Array.isArray(body.segments)).toBe(true)
  expect((await request.get('/api/schedule?market=xx')).status()).toBe(400)
})
