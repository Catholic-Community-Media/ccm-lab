import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, page, baseURL }) => {
  await addLabCookie(context, baseURL)
  // Podbean MP3s are served from the local tone fixture (600 s, no real audio download in tests).
  await page.route((url) => url.hostname !== 'localhost' && /\.mp3(\?|$)/i.test(url.href), (route) =>
    route.fulfill({ path: 'public/test-fixtures/tone.mp3', contentType: 'audio/mpeg' }),
  )
})

test('episode controls: seek, back 15, forward 30', async ({ page }) => {
  await page.goto('/shows/wake-up')
  await page.getByRole('button', { name: /^Play / }).first().click()
  const audio = page.locator('audio[data-ccm-audio]')
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime > 0.5)).toBe(true)
  const bar = page.getByRole('region', { name: 'Radio player' })
  await expect(bar.getByRole('slider', { name: 'Seek' })).toBeVisible()
  await bar.getByRole('button', { name: 'Back 15 seconds' }).click()
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime < 0.6)).toBe(true)
  await expect(bar.getByRole('button', { name: 'Forward 30 seconds' })).toBeEnabled()
})

test('an episode that errors mid-play resumes near where it stopped', async ({ page }) => {
  await page.goto('/shows/wake-up')
  await page.getByRole('button', { name: /^Play / }).first().click()
  const audio = page.locator('audio[data-ccm-audio]')
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime > 1)).toBe(true)
  const before = await audio.evaluate((a: HTMLAudioElement) => a.currentTime)
  await audio.evaluate((a: HTMLAudioElement) => a.dispatchEvent(new Event('error')))
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime >= 0.9)).toBe(true)
  expect(await audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThanOrEqual(before - 0.5)
})
