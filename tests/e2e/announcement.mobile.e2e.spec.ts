import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

// Plan 18, lab only, after `.superpowers/sdd/p18-state.sh long`: phones clamp to two lines with More/Less.
test.skip(process.env.ANNOUNCE_STATE !== 'long', 'seed the long state first')
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('a long notice shows two lines + More, expands, and stays at the top', async ({ page }) => {
  await page.goto('/')
  const s = page.locator('section[aria-label="Announcement"]')
  const text = s.locator('.announce__text')
  await expect(text).toContainText('The office is closed Friday')
  const lines = async () => text.evaluate((el) => ({ h: el.clientHeight, lh: parseFloat(getComputedStyle(el).lineHeight) }))
  const before = await lines()
  expect(before.h).toBeLessThanOrEqual(2 * before.lh + 2)
  const more = s.getByRole('button', { name: 'More' })
  await expect(more).toBeVisible()
  await page.screenshot({ path: '.superpowers/sdd/p18-mobile-collapsed.png' })
  await more.click()
  const less = s.getByRole('button', { name: 'Less' })
  await expect(less).toHaveAttribute('aria-expanded', 'true')
  expect((await lines()).h).toBeGreaterThan(before.h)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.evaluate(() => window.scrollTo(0, 1500))
  await page.waitForTimeout(400)
  expect((await s.boundingBox())!.y).toBeLessThan(150)
  await page.screenshot({ path: '.superpowers/sdd/p18-mobile-expanded.png' })
})
