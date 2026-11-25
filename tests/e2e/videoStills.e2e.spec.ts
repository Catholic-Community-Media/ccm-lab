import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

// Lab: WakeUp's show page has a YouTube module (a /live/ link) and Latest videos.
test.use({ viewport: { width: 1280, height: 900 } })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('video modules show the video still, and clicking it loads the player', async ({ page }) => {
  await page.goto('/shows/wake-up')
  const box = page.locator('.blk-video').first()
  const still = box.locator('img.embed__still')
  await expect(still).toBeVisible()
  await expect.poll(() => still.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(120)
  expect(await still.getAttribute('src')).toMatch(/^https:\/\/i\.ytimg\.com\/vi\/0ae-9wI0QB8\//)
  await box.screenshot({ path: '.superpowers/sdd/video-still.png' })
  await box.getByRole('button').click()
  await expect(box.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/0ae-9wI0QB8/)
})
