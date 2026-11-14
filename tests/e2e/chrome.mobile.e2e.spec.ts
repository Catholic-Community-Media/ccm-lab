import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('menu sheet opens, traps focus, closes with Esc and restores focus', async ({ page }) => {
  await page.goto('/')
  const menuButton = page.getByRole('button', { name: 'Menu', exact: true })
  await menuButton.click()
  const dialog = page.getByRole('dialog', { name: 'Menu' })
  await expect(dialog).toBeVisible()
  for (const name of ['Listen', 'Watch', 'Give']) await expect(dialog.getByRole('link', { name, exact: true }).first()).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'About' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(dialog.locator(':focus')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(menuButton).toBeFocused()
})

test('Give is one tap away in the header on phones', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('banner').getByRole('link', { name: 'Give' })).toBeVisible()
})

test('no horizontal scroll on phones', async ({ page }) => {
  await page.goto('/')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})

test('phones keep the compact header with the mark, at the top of the page too', async ({ page }) => {
  await page.goto('/listen')
  await expect(page.locator('.site-header__mark')).toBeVisible()
  await expect(page.locator('.site-header__logos')).toBeHidden()
  await expect(page.locator('.site-header__inner')).toHaveCSS('height', '64px')
})
