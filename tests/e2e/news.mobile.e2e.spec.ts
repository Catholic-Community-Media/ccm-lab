import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))
test('phone: /news has no sideways scroll and the lead is first', async ({ page }) => {
  await page.goto('/news')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  await expect(page.locator('.news-card').first()).toHaveClass(/news-card--lead/)
})
