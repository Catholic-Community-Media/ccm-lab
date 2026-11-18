import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

// Runs against the lab's real board: Menu & pages → Give button has Donate (/donate) as "Give goes to" and
// Coffee Club among "More ways to give"; the Ways to Give column is gone from the menu bar.
test.use({ viewport: { width: 1280, height: 900 } })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('Give donates in one click; the Give column is off the menu bar', async ({ page }) => {
  await page.goto('/listen')
  const header = page.locator('header.site-header')
  await expect(header.getByRole('button', { name: 'Ways to Give', exact: true })).toHaveCount(0)
  await header.getByRole('link', { name: 'Give', exact: true }).click()
  await expect(page).toHaveURL(/\/donate$/)
})

test('▾ opens the other ways to give by click; Esc closes and returns focus', async ({ page }) => {
  await page.goto('/listen')
  const chev = page.getByRole('button', { name: 'More ways to give' })
  await chev.click()
  await expect(chev).toHaveAttribute('aria-expanded', 'true')
  const list = page.getByRole('list', { name: 'More ways to give' })
  await expect(list.getByRole('link', { name: 'Coffee Club' })).toBeVisible()
  await expect(list.getByRole('link', { name: 'Donate' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(chev).toHaveAttribute('aria-expanded', 'false')
  await expect(chev).toBeFocused()
})

test('hover opens, click-away closes, keyboard reaches the list, axe clean', async ({ page }) => {
  await page.goto('/listen')
  await page.getByRole('button', { name: 'More ways to give' }).hover()
  const list = page.getByRole('list', { name: 'More ways to give' })
  const coffee = list.getByRole('link', { name: 'Coffee Club' })
  await expect(coffee).toBeVisible()
  const r = await new AxeBuilder({ page }).analyze()
  expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
  await page.mouse.click(10, 600)
  await expect(coffee).toBeHidden()
  await page.getByRole('button', { name: 'More ways to give' }).focus()
  await page.keyboard.press('Enter')
  await expect(list.getByRole('link').first()).toBeFocused()
  await coffee.click()
  await expect(page).toHaveURL(/\/coffee-club$/)
  await expect(coffee).toBeHidden()
})
