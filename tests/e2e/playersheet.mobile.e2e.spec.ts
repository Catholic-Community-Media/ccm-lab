import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, page, baseURL }) => {
  await addLabCookie(context, baseURL)
  await page.route(
    (url) => url.hostname !== 'localhost' && /streamguys/i.test(url.href),
    (route) => route.fulfill({ path: 'public/test-fixtures/tone.mp3', contentType: 'audio/mpeg' }),
  )
})

test('tapping the bar title opens a full-screen player sheet that controls playback', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /^Open player:/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Player' })
  await expect(sheet).toBeVisible()
  await sheet.getByRole('button', { name: 'Play live radio' }).click()
  await expect(sheet.getByRole('button', { name: 'Pause' })).toBeVisible()
  await sheet.getByRole('radio', { name: 'New Orleans' }).check()
  await expect(sheet).toContainText('New Orleans')
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(page.getByRole('button', { name: /^Open player:/ })).toBeFocused()
  await expect(page.locator('audio[data-ccm-audio]')).toHaveJSProperty('paused', false)
})

