import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, page, baseURL }) => {
  await addLabCookie(context, baseURL)
  // Podbean MP3s are served from the local tone fixture (no real audio download in tests).
  await page.route((url) => url.hostname !== 'localhost' && /\.mp3(\?|$)/i.test(url.href), (route) =>
    route.fulfill({ path: 'public/test-fixtures/tone.mp3', contentType: 'audio/mpeg' }),
  )
})

test('shows index lists the visible shows and hides unpublished ones', async ({ page }) => {
  await page.goto('/shows')
  await expect(page.getByRole('heading', { level: 1, name: 'Shows' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Wake Up!/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Rosary with the Men of Hunt/ })).toBeVisible()
  await expect(page.getByText('Fr. Mark Beard Homilies')).toHaveCount(0)
  expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
})

test('a Wake Up! episode plays in the persistent bar and keeps playing across navigation', async ({ page }) => {
  await page.goto('/shows/wake-up')
  const first = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: /^Play / }) }).first()
  const title = (await first.getByRole('heading').textContent())!.trim()
  await first.getByRole('button', { name: /^Play / }).click()
  const bar = page.getByRole('region', { name: 'Radio player' })
  await expect(bar).toContainText(title)
  const audio = page.locator('audio[data-ccm-audio]')
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.3)).toBe(true)
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Shows', exact: true }).click()
  await expect(page).toHaveURL(/\/shows$/)
  await expect(bar).toContainText(title)
})

test('the rosary page highlights today’s mysteries and loads Lightcast only on tap', async ({ page }) => {
  await page.goto('/shows/rosary-hunt')
  await expect(page.getByText('Today', { exact: true })).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  await page.getByRole('button', { name: /Play the Rosary/ }).click()
  await expect(page.locator('iframe[src*="lightcast.com/embed/player.php?id=53412"]')).toHaveCount(1)
})

test('Wake Up! show page: airtimes, 3 latest episodes and the Podbean archive link', async ({ page }) => {
  await page.goto('/shows/wake-up')
  await expect(page.getByRole('heading', { name: 'Hear it on Catholic Community Media' })).toBeVisible()
  await expect(page.locator('.show__airtimes').first()).toContainText('Mon–Fri · 7:00 AM')
  await expect(page.locator('section[aria-labelledby="eps-h"] li.episode')).toHaveCount(3)
  await expect(page.getByRole('link', { name: /Full archive on Podbean/ })).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
})

test('an EWTN show page is attributed to EWTN and links out for episodes', async ({ page }) => {
  await page.goto('/shows/called-to-communion')
  await expect(page.getByText('An EWTN Global Catholic Radio program')).toBeVisible()
  await expect(page.getByRole('link', { name: /833-288-EWTN/ })).toHaveAttribute('href', 'tel:8332883986')
  const ep = page.getByRole('link', { name: /The Antichrist/ })
  await expect(ep).toHaveAttribute('href', 'https://www.ewtn.com/radio/shows/called-to-communion')
  await expect(ep).toHaveAttribute('target', '_blank')
  await expect(page.getByRole('link', { name: /Episodes & more from EWTN/ })).toBeVisible()
  await expect(page.locator('.more-programs a').first()).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
})

test('shows index links national shows to our own page', async ({ page }) => {
  await page.goto('/shows')
  await expect(page.getByRole('link', { name: /Called to Communion/ })).toHaveAttribute('href', '/shows/called-to-communion')
})

test('a non-EWTN national show is attributed to its own network, never EWTN', async ({ page }) => {
  await page.goto('/shows/kresta-in-the-afternoon')
  await expect(page.getByText('An Ave Maria Radio program')).toBeVisible()
  await expect(page.locator('main')).not.toContainText('EWTN')
  const more = page.getByRole('link', { name: /More from Ave Maria Radio →/ })
  await expect(more).toHaveAttribute('href', 'https://avemariaradio.net/')
  await expect(more).toHaveAttribute('target', '_blank')
})
