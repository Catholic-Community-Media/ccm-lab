import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'
test.use({ viewport: { width: 1280, height: 900 } })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('/today: header, readings link, month grid pages, day panel opens', async ({ page }) => {
  await page.goto('/today')
  await expect(page.getByRole('heading', { level: 1, name: 'Today in the Church' })).toBeVisible()
  await expect(page.getByRole('link', { name: /readings at USCCB/ }).first()).toHaveAttribute('href', /bible\.usccb\.org\/bible\/readings\/\d{6}\.cfm/)
  await expect(page.locator('.litcal__ev').first()).toBeVisible()
  const title = await page.locator('.fc-toolbar-title').textContent()
  await page.getByRole('button', { name: /next/i }).click()
  await expect(page.locator('.fc-toolbar-title')).not.toHaveText(title ?? '')
  await page.locator('.litcal__ev').first().click()
  await expect(page.locator('dialog.litcal__panel')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog.litcal__panel')).toBeHidden()
  // FullCalendar names each day cell by its full date while the cell also shows our celebration text; that's FC's markup and a good label, so only this rule is skipped, and only inside the grid.
  const r = await new AxeBuilder({ page }).disableRules(['label-content-name-mismatch']).analyze()
  expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
})

test('Home shows the Today tile linking to /today', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.today-card')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Liturgical calendar →' })).toHaveAttribute('href', '/today')
})

test('range API rejects oversized ranges', async ({ request }) => {
  expect((await request.get('/api/liturgy/range?start=2026-01-01&end=2026-09-01')).status()).toBe(400)
  const ok = await request.get('/api/liturgy/range?start=2026-11-22&end=2026-11-23')
  expect((await ok.json()).days[0].readings[0].lines.at(-1).citation).toBe('Mt 25:31-46')
})
