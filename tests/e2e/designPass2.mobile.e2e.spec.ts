import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

// Plan 17 (design pass 2) on the lab, phones.
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('player bar drops Donate on phones and keeps Get app', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.player--bar .player__donate')).toBeHidden()
  await expect(page.locator('.player__getapp').first()).toBeVisible()
})

test('schedule days stack and the carousel arrows are hidden', async ({ page }) => {
  await page.goto('/schedule')
  await expect(page.locator('.sched-carousel__btn').first()).toBeHidden()
  const days = page.locator('.sched__day')
  const a = await days.nth(0).boundingBox()
  const b = await days.nth(1).boundingBox()
  expect(b!.y).toBeGreaterThan(a!.y)
})

test('WakeUp Local Program page has no sideways scroll', async ({ page }) => {
  await page.goto('/shows/wake-up')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
