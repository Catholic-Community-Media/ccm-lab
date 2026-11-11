import { expect, test } from '@playwright/test'
import { addLabCookie, routeSeekableMp3 } from './helpers'

test.beforeEach(async ({ context, page, baseURL }) => {
  await addLabCookie(context, baseURL)
  // Podbean MP3s come from the local 600 s tone fixture, with byte-range support so seeking works.
  await routeSeekableMp3(page)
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

const MP3 = (url: URL) => url.hostname !== 'localhost' && /\.mp3(\?|$)/i.test(url.href)
type Audio = HTMLAudioElement

async function startFirstEpisode(page: import('@playwright/test').Page) {
  await page.goto('/shows/wake-up')
  const first = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: /^Play / }) }).first()
  const title = (await first.getByRole('heading').textContent())!.trim()
  await first.getByRole('button', { name: /^Play / }).click()
  const audio = page.locator('audio[data-ccm-audio]')
  await expect.poll(() => audio.evaluate((a: Audio) => !a.paused && a.currentTime > 0.3)).toBe(true)
  return { audio, title, bar: page.getByRole('region', { name: 'Radio player' }) }
}

/** Seek via the slider and let the position settle (timeupdate records it asynchronously). */
async function seekSlider(page: import('@playwright/test').Page, bar: import('@playwright/test').Locator, audio: import('@playwright/test').Locator, sec: number) {
  await bar.getByRole('slider', { name: 'Seek' }).fill(String(sec))
  await expect.poll(() => audio.evaluate((a: Audio) => a.currentTime)).toBeGreaterThanOrEqual(sec - 1)
  await page.waitForTimeout(600)
}

test('seek slider moves playback to the chosen second', async ({ page }) => {
  const { audio, bar } = await startFirstEpisode(page)
  await bar.getByRole('slider', { name: 'Seek' }).fill('90')
  await expect.poll(() => audio.evaluate((a: Audio) => a.currentTime)).toBeGreaterThanOrEqual(89)
  expect(await audio.evaluate((a: Audio) => a.currentTime)).toBeLessThan(93)
})

test('back 15 and forward 30 move relative to the current position', async ({ page }) => {
  const { audio, bar } = await startFirstEpisode(page)
  await bar.getByRole('slider', { name: 'Seek' }).fill('60')
  await expect.poll(() => audio.evaluate((a: Audio) => a.currentTime)).toBeGreaterThanOrEqual(59)
  await bar.getByRole('button', { name: 'Back 15 seconds' }).click()
  await expect.poll(() => audio.evaluate((a: Audio) => Math.abs(a.currentTime - 45) < 2)).toBe(true)
  await bar.getByRole('button', { name: 'Forward 30 seconds' }).click()
  await expect.poll(() => audio.evaluate((a: Audio) => Math.abs(a.currentTime - 75) < 2)).toBe(true)
})

test('an episode that errors mid-play reloads and resumes near where it stopped', async ({ page }) => {
  const { audio, bar } = await startFirstEpisode(page)
  await seekSlider(page, bar, audio, 120)
  const before = await audio.evaluate((a: Audio) => a.currentTime)
  // Record when the reconnect really reloads the element (load() empties it).
  await audio.evaluate((a: Audio) => {
    ;(window as unknown as { __reloaded: boolean }).__reloaded = false
    a.addEventListener('emptied', () => { ;(window as unknown as { __reloaded: boolean }).__reloaded = true })
    a.dispatchEvent(new Event('error'))
  })
  await expect.poll(() => page.evaluate(() => (window as unknown as { __reloaded: boolean }).__reloaded), { timeout: 8_000 }).toBe(true)
  await expect.poll(() => audio.evaluate((a: Audio) => !a.paused && a.currentTime >= 1 && a.readyState >= 2)).toBe(true)
  expect(await audio.evaluate((a: Audio) => a.currentTime)).toBeGreaterThanOrEqual(before - 1)
})

test('a failed episode reloads from near its old position when played again', async ({ page }) => {
  await page.clock.install()
  const { audio, title, bar } = await startFirstEpisode(page)
  await seekSlider(page, bar, audio, 120)
  const before = await audio.evaluate((a: Audio) => a.currentTime)
  // The connection dies for good: every retry is refused.
  await page.unroute(MP3)
  await page.route(MP3, (route) => route.abort())
  await audio.evaluate((a: Audio) => a.dispatchEvent(new Event('error')))
  await expect(bar).toHaveAttribute('data-attempt', '1')
  // Jump past the 5-minute give-up; the next retry then fails for good.
  await page.clock.fastForward('06:00')
  await expect(bar.getByText(/Can.t reach the stream/)).toBeVisible({ timeout: 10_000 })
  // Network is back: the episode's own Play button restarts it where it stopped.
  await page.unroute(MP3)
  await routeSeekableMp3(page)
  await page.getByRole('button', { name: `Play ${title}` }).click()
  await expect.poll(() => audio.evaluate((a: Audio) => !a.paused && a.readyState >= 2), { timeout: 10_000 }).toBe(true)
  expect(await audio.evaluate((a: Audio) => a.currentTime)).toBeGreaterThanOrEqual(before - 1)
})

test('while an episode plays, Live radio returns to the live stream', async ({ page }) => {
  await page.route('**/api/schedule?**', (r) => r.fulfill({ json: { market: 'br', segments: [] } }))
  await page.route((url) => url.hostname !== 'localhost' && /streamguys/i.test(url.href), (route) =>
    route.fulfill({ path: 'public/test-fixtures/tone.mp3', contentType: 'audio/mpeg' }),
  )
  await page.goto('/shows/wake-up')
  await page.getByRole('button', { name: /^Play / }).first().click()
  const bar = page.getByRole('region', { name: 'Radio player' })
  const audio = page.locator('audio[data-ccm-audio]')
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.3)).toBe(true)
  await bar.getByRole('button', { name: 'Back to live radio' }).click()
  await expect(bar.locator('.player__title--static')).toHaveText('Live radio')
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => /streamguys/i.test(a.currentSrc) && !a.paused)).toBe(true)
  await expect(bar.getByRole('button', { name: 'Back to live radio' })).toHaveCount(0)
})

test('while an episode plays, choosing a market switches to that market live', async ({ page }) => {
  await page.route('**/api/schedule?**', (r) => r.fulfill({ json: { market: 'br', segments: [] } }))
  await page.route((url) => url.hostname !== 'localhost' && /streamguys/i.test(url.href), (route) =>
    route.fulfill({ path: 'public/test-fixtures/tone.mp3', contentType: 'audio/mpeg' }),
  )
  await page.goto('/shows/wake-up')
  await page.getByRole('button', { name: /^Play / }).first().click()
  const bar = page.getByRole('region', { name: 'Radio player' })
  await expect(bar.getByRole('button', { name: 'Back to live radio' })).toBeVisible()
  const market = bar.getByRole('group', { name: 'Market' })
  const other = (await market.getByRole('radio', { name: 'Baton Rouge' }).isChecked()) ? 'New Orleans' : 'Baton Rouge'
  await market.getByRole('radio', { name: other }).check()
  await expect(bar.locator('.player__title--static')).toHaveText('Live radio')
  await expect(market.getByRole('radio', { name: other })).toBeChecked()
})

test('an episode pulses but shows no on-air light', async ({ page }) => {
  await page.goto('/shows/wake-up')
  await page.getByRole('button', { name: /^Play / }).first().click()
  const bar = page.getByRole('region', { name: 'Radio player' })
  await expect(bar).toHaveAttribute('data-playing', 'true')
  await expect(bar).not.toHaveAttribute('data-live', 'true')
  await expect(bar.locator('.player__title--static .player__onair')).toBeHidden()
})
