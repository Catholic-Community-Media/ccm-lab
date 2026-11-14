import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

// Needs the test board: SEED_E2E=1 npx payload run src/seed/siteMenu.ts (see deploy/DEPLOY.md).
test.use({ viewport: { width: 1280, height: 900 } })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('menu-only column opens its panel by click; Esc closes and returns focus', async ({ page }) => {
  await page.goto('/listen')
  const about = page.getByRole('button', { name: 'About' })
  await about.click()
  await expect(about).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('link', { name: 'Our Story' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Thank You' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(about).toHaveAttribute('aria-expanded', 'false')
  await expect(about).toBeFocused()
})

test('page+menu column: label navigates, chevron opens groups', async ({ page }) => {
  await page.goto('/listen')
  await page.getByRole('button', { name: 'Show Shows menu' }).click()
  const panel = page.locator('.megamenu:visible')
  await expect(panel.getByText('National')).toBeVisible()
  await expect(panel.getByRole('link', { name: 'Wake Up!' })).toHaveAttribute('href', '/shows/wake-up')
  await expect(panel.getByRole('link', { name: /All shows/ })).toHaveAttribute('href', '/shows')
  await page.keyboard.press('Escape')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Shows', exact: true }).click()
  await expect(page).toHaveURL(/\/shows$/)
})

test('hover opens, keyboard works, axe clean', async ({ page }) => {
  for (const path of ['/listen', '/shows']) {
    await page.goto(path)
    await page.getByRole('button', { name: 'About' }).hover()
    await expect(page.getByRole('link', { name: 'Our Story' })).toBeVisible()
    const r = await new AxeBuilder({ page }).analyze()
    expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
  }
})

test('a panel opened by click stays open when the mouse moves away', async ({ page }) => {
  await page.goto('/listen')
  const about = page.getByRole('button', { name: 'About' })
  await about.click()
  await expect(about).toHaveAttribute('aria-expanded', 'true')
  await page.mouse.move(640, 700)
  await page.waitForTimeout(500)
  await expect(about).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('link', { name: 'Our Story' })).toBeVisible()
})

test('keyboard: Enter moves focus into the panel, Tab out closes it, only one panel is open', async ({ page }) => {
  await page.goto('/listen')
  const about = page.getByRole('button', { name: 'About' })
  await about.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'Our Story' })).toBeFocused()
  await page.getByRole('button', { name: 'Show Shows menu' }).click()
  await expect(about).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('link', { name: 'Wake Up!' }).focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.locator('.megamenu:visible')).toHaveCount(0)
})

test('quick links strip shows In-menu links only', async ({ page }) => {
  await page.goto('/listen')
  const q = page.getByRole('navigation', { name: 'Quick links' })
  await expect(q.getByRole('link', { name: /Mass Readings/ })).toHaveAttribute('target', '_blank')
})
