import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

// Real lab board, as in giveMenu.e2e.spec.ts.
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('phone: header Give donates in one tap, no ▾', async ({ page }) => {
  await page.goto('/listen')
  const header = page.locator('header.site-header')
  await expect(header.getByRole('button', { name: 'More ways to give' })).toBeHidden()
  await header.getByRole('link', { name: 'Give', exact: true }).click()
  await expect(page).toHaveURL(/\/donate$/)
})

test('phone menu: Give button donates; a Ways to Give row lists the other ways', async ({ page }) => {
  await page.goto('/listen')
  await page.getByRole('button', { name: 'Menu' }).click()
  const sheet = page.getByRole('dialog', { name: 'Menu' })
  await expect(sheet.locator('.sheet__q--give')).toHaveAttribute('href', '/donate')
  const row = sheet.getByRole('button', { name: 'Ways to Give' })
  await expect(row).toHaveAttribute('aria-expanded', 'false')
  await row.click()
  await sheet.getByRole('link', { name: 'Coffee Club' }).click()
  await expect(page).toHaveURL(/\/coffee-club$/)
  await expect(sheet).toBeHidden()
})
