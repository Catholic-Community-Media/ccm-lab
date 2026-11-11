import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { MYSTERY_LABEL, mysteriesFor } from '../../src/lib/rosary'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, page, baseURL }) => {
  await addLabCookie(context, baseURL)
  await page.route('**/api/schedule?**', (r) => r.fulfill({ json: { market: 'br', segments: [] } }))
  await page.route((url) => url.hostname !== 'localhost' && /streamguys/i.test(url.href), (route) =>
    route.fulfill({ path: 'public/test-fixtures/tone.mp3', contentType: 'audio/mpeg' }),
  )
})

test('Watch page: Wake Up! live loads only on tap; rosary shows today; recent videos or a YouTube link', async ({ page }) => {
  await page.goto('/watch')
  await expect(page.getByRole('heading', { level: 1, name: 'Watch' })).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  await page.getByRole('button', { name: /Watch Wake Up! live/ }).click()
  await expect(page.locator('iframe[src*="player.php?id=53390"]')).toHaveCount(1)
  await expect(page.getByRole('region', { name: 'Rosary' })).toContainText(`Today: ${MYSTERY_LABEL[mysteriesFor(new Date())]}`)
  const videos = page.getByRole('region', { name: 'Recent videos' })
  await expect(videos.getByRole('link', { name: /YouTube/ }).or(videos.getByRole('button', { name: /^Play video/ })).first()).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
})

test('opening Watch while radio plays offers one-tap Pause radio', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('region', { name: 'Radio player' }).getByRole('button', { name: 'Play live radio' }).click()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Watch', exact: true }).click()
  await page.getByRole('button', { name: 'Pause radio' }).click()
  await expect(page.locator('audio[data-ccm-audio]')).toHaveJSProperty('paused', true)
  await expect(page.getByRole('button', { name: 'Pause radio' })).toHaveCount(0)
})
