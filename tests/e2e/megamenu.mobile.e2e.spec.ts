import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('phone sheet: accordion rows, page+menu chevron, one open at a time', async ({ page }) => {
  await page.goto('/listen')
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Menu' })
  await sheet.getByRole('button', { name: 'About' }).click()
  await expect(sheet.getByRole('link', { name: 'Our Story' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Show Shows menu' }).click()
  await expect(sheet.getByRole('link', { name: 'Our Story' })).toBeHidden()
  await expect(sheet.getByText('Local')).toBeVisible()
  await sheet.getByRole('link', { name: 'Wake Up!' }).click()
  await expect(page).toHaveURL(/\/shows\/wake-up$/)
  await expect(sheet).toBeHidden()
})

test('player bar stays visible with the sheet open', async ({ page }) => {
  await page.goto('/listen')
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await expect(page.getByRole('button', { name: /^Open player:/ })).toBeInViewport()
})
