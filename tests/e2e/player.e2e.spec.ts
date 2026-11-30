import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, page, baseURL }) => {
  await addLabCookie(context, baseURL)
  // Serve the local tone for whatever stream URL the Markets global points at.
  await page.route(
    (url) => url.hostname !== 'localhost' && /\.(mp3|aac)$|stream|icecast|streamguys/i.test(url.href),
    (route) => route.fulfill({ path: 'public/test-fixtures/tone.mp3', contentType: 'audio/mpeg' }),
  )
})

test('live audio keeps playing across client-side navigation', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()

  const audio = page.locator('audio[data-ccm-audio]')
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.5)).toBe(true)
  const instance = await audio.getAttribute('data-instance')

  // Any internal link will do: a top-level Main-nav page if the menu has one, else the footer (lab menus vary).
  await page
    .locator('nav[aria-label="Main"] a.mm-link[href^="/"]:not([href="/"]), footer.site-footer a[href^="/"]:not([href="/"]):not([target])')
    .first()
    .click()
  await expect.poll(() => new URL(page.url()).pathname).not.toBe('/')

  expect(await audio.getAttribute('data-instance')).toBe(instance)
  const t1 = await audio.evaluate((a: HTMLAudioElement) => a.currentTime)
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(t1 + 0.5)
  await expect(page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Pause' })).toBeVisible()
})

test('market choice is remembered', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('region', { name: 'Radio player' }).getByRole('group', { name: 'Station' }).getByRole('radio', { name: 'New Orleans' }).check()
  await page.reload()
  await expect(page.getByRole('region', { name: 'Radio player' }).getByRole('group', { name: 'Station' }).getByRole('radio', { name: 'New Orleans' })).toBeChecked()
})

test('a live stream that ends goes to reconnecting, not paused', async ({ page }) => {
  await page.route(
    (url) => url.hostname !== 'localhost' && /streamguys/i.test(url.href),
    (route) => route.fulfill({ path: 'public/test-fixtures/tone-2s.mp3', contentType: 'audio/mpeg' }),
  )
  await page.goto('/')
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()
  await expect(page.getByText('Reconnecting…')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Pause' })).toBeVisible()
})

test('a stream that fails at startup is retried, not silently paused', async ({ page }) => {
  await page.route((url) => url.hostname !== 'localhost' && /streamguys/i.test(url.href), (route) => route.abort())
  await page.goto('/')
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()
  await expect(page.getByText(/Connecting…|Reconnecting…/)).toBeVisible()
  await expect(page.getByText('Reconnecting…')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Pause' })).toBeVisible()
})

test('each failed retry counts once', async ({ page }) => {
  await page.route((url) => url.hostname !== 'localhost' && /streamguys/i.test(url.href), (route) => route.abort())
  await page.goto('/')
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()
  const bar = page.locator('section.player')
  await expect(page.getByText('Reconnecting…')).toBeVisible()
  await expect(bar).toHaveAttribute('data-attempt', '1')
  await page.waitForTimeout(400)
  await expect(bar).toHaveAttribute('data-attempt', '1')
  await expect(bar).toHaveAttribute('data-attempt', '2', { timeout: 5_000 })
  await page.waitForTimeout(800)
  await expect(bar).toHaveAttribute('data-attempt', '2')
})

test('switching market while paused resumes the newly selected market', async ({ page }) => {
  // No program known: the title falls back to "Live radio"; the market is shown by the selector.
  await page.route('**/api/schedule?**', (r) => r.fulfill({ json: { market: 'br', segments: [] } }))
  await page.goto('/')
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()
  await expect(page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Pause' })).toBeVisible()
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' })).toBeVisible()
  const nolaName = 'New Orleans'
  await page.getByRole('region', { name: 'Radio player' }).getByRole('group', { name: 'Station' }).getByRole('radio', { name: nolaName }).check()
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()
  await expect(page.locator('.player__title--static')).toHaveText('Live radio')
  await expect(page.getByRole('region', { name: 'Radio player' }).getByRole('group', { name: 'Station' }).getByRole('radio', { name: nolaName })).toBeChecked()
})

test('switching market while playing with a failing stream still reconnects', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()
  await expect(page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Pause' })).toBeVisible()
  await expect.poll(() => page.locator('audio[data-ccm-audio]').evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.3)).toBe(true)
  // From now on every stream request fails.
  await page.unroute((url) => url.hostname !== 'localhost' && /\.(mp3|aac)$|stream|icecast|streamguys/i.test(url.href)).catch(() => {})
  await page.route((url) => url.hostname !== 'localhost' && /\.(mp3|aac)$|stream|icecast|streamguys/i.test(url.href), (route) => route.abort())
  await page.getByRole('region', { name: 'Radio player' }).getByRole('group', { name: 'Station' }).getByRole('radio', { name: 'New Orleans' }).check()
  await expect(page.getByText('Reconnecting…')).toBeVisible({ timeout: 5_000 })
})

test('a stream connection that hangs without data is treated as a failure', async ({ page }) => {
  // Never fulfill or abort: the request hangs open.
  await page.route((url) => url.hostname !== 'localhost' && /streamguys/i.test(url.href), () => {})
  await page.goto('/')
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()
  await expect(page.getByText('Connecting…')).toBeVisible()
  await expect(page.getByText('Reconnecting…')).toBeVisible({ timeout: 12_000 })
})

test('a spurious stalled event during healthy playback does not force a reconnect', async ({ page }) => {
  await page.route((url) => url.hostname !== 'localhost' && /streamguys/i.test(url.href), (route) =>
    route.fulfill({ path: 'public/test-fixtures/tone.mp3', contentType: 'audio/mpeg' }),
  )
  await page.goto('/')
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()
  const audio = page.locator('audio[data-ccm-audio]')
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.5)).toBe(true)
  // Record every attempt value the bar shows, so a brief reconnect that recovers cannot slip past.
  await page.evaluate(() => {
    const bar = document.querySelector('section.player')!
    const seen: string[] = [bar.getAttribute('data-attempt')!]
    ;(window as unknown as { __attempts: string[] }).__attempts = seen
    new MutationObserver(() => seen.push(bar.getAttribute('data-attempt')!)).observe(bar, { attributes: true, attributeFilter: ['data-attempt'] })
  })
  // iOS Safari fires these during healthy playback.
  await audio.evaluate((a: HTMLAudioElement) => a.dispatchEvent(new Event('stalled')))
  await page.waitForTimeout(11_000)
  const bar = page.locator('section.player')
  await expect(page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Pause' })).toBeVisible()
  await expect(page.getByText('Reconnecting…')).toHaveCount(0)
  await expect(bar).toHaveAttribute('data-attempt', '0')
  expect(await page.evaluate(() => (window as unknown as { __attempts: string[] }).__attempts)).toEqual(['0'])
})

test('starting the main player pauses a basic-player fallback that is playing', async ({ page }) => {
  await page.goto('/listen')
  await page.getByText('Having trouble? Use the basic player').click()
  const fallback = page.locator('details audio[controls]').first()
  await fallback.evaluate((a: HTMLAudioElement) => a.play())
  await expect.poll(() => fallback.evaluate((a: HTMLAudioElement) => !a.paused)).toBe(true)
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()
  await expect.poll(() => fallback.evaluate((a: HTMLAudioElement) => a.paused)).toBe(true)
})

test('the bar has one station switch: both markets and overflowFM', async ({ page }) => {
  await page.goto('/')
  const group = page.getByRole('region', { name: 'Radio player' }).getByRole('group', { name: 'Station' })
  await expect(group).toHaveCount(1)
  await expect(group.getByRole('radio')).toHaveCount(3)
  await group.getByRole('radio', { name: 'overflowFM' }).check()
  const bar = page.getByRole('region', { name: 'Radio player' })
  await expect(bar.getByTestId('on-now').first()).toHaveText('Contemporary Catholic & Sacred Music Mix')
  await page.reload()
  await expect(page.getByRole('region', { name: 'Radio player' }).getByRole('group', { name: 'Station' }).getByRole('radio', { name: 'overflowFM' })).toBeChecked()
})

test('while live radio plays, the bar pulses and shows the red on-air light', async ({ page }) => {
  await page.goto('/')
  const bar = page.getByRole('region', { name: 'Radio player' })
  await expect(bar.locator('.player__title--static .player__onair')).toBeHidden()
  await bar.getByRole('button', { name: 'Play live radio' }).click()
  await expect(bar).toHaveAttribute('data-playing', 'true')
  await expect(bar).toHaveAttribute('data-live', 'true')
  await expect(bar.locator('.player__title--static .player__onair')).toBeVisible()
  await bar.getByRole('button', { name: 'Pause' }).click()
  await expect(bar).not.toHaveAttribute('data-playing', 'true')
  await expect(bar.locator('.player__title--static .player__onair')).toBeHidden()
})
