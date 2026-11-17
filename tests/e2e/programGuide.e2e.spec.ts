import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { addLabCookie, signIn } from './helpers'
import { chicagoToday } from '../../src/lib/schedule/chicago'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('By day is the default; Weekly grid shows the typical week with its key, keeps the market, and prints', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/schedule?market=nola')
  const views = page.getByRole('navigation', { name: 'View' })
  await expect(views.getByRole('link', { name: 'By day' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.sched__day').first()).toBeVisible()
  await expect(page.locator('.guide')).toBeHidden()

  await views.getByRole('link', { name: 'Weekly grid' }).click()
  await expect(page).toHaveURL(/view=grid/)
  await expect(page).toHaveURL(/market=nola/)
  await expect(views.getByRole('link', { name: 'Weekly grid' })).toHaveAttribute('aria-current', 'page')
  const table = page.getByRole('table', { name: /typical week of New Orleans/ })
  await expect(table).toBeVisible()
  await expect(table.getByRole('columnheader')).toHaveText(['Time', ...DAYS])
  await expect(table.getByRole('rowheader')).toHaveCount(48)
  await expect(table.getByRole('rowheader').first()).toHaveText('12:00 am')
  await expect(page.locator('.sched__day').first()).toBeHidden()
  await expect(page.getByRole('list', { name: 'Key' }).getByRole('listitem')).toHaveText(['Local programs', 'From our partner networks', 'EWTN'])
  await expect(table.locator('td[data-type="ewtn"]').first()).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])

  await page.getByRole('navigation', { name: 'Market' }).getByRole('link', { name: /Baton Rouge/ }).click()
  await expect(page).toHaveURL(/market=br/)
  await expect(page).toHaveURL(/view=grid/)
  const wake = page.getByRole('table', { name: /typical week of Baton Rouge/ }).locator('td[data-type="local"]', { hasText: 'Wake Up!' }).first()
  await expect(wake).toHaveAttribute('colspan', '5')
  await expect(wake).toHaveAttribute('rowspan', '2')
  await expect(wake).toContainText('Local program')

  await page.evaluate(() => { (window as unknown as { __printed: number }).__printed = 0; window.print = () => { (window as unknown as { __printed: number }).__printed++ } })
  const print = page.getByRole('button', { name: 'Print program guide' })
  expect((await print.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await print.click()
  expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1)
})

test('phones: no view switch, and ?view=grid still shows By day', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/schedule?view=grid')
  await expect(page.getByRole('navigation', { name: 'View' })).toBeHidden()
  await expect(page.locator('.sched__day').first()).toBeVisible()
  await expect(page.locator('.guide')).toBeHidden()
})

test.describe('program guide fixtures (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')

  test('a partner-network weekly program is sky, a special this week is in the box and not in the grid', async ({ page }) => {
    await signIn(page, 'admin')
    const kresta = (await (await page.request.get('/api/shows?where[slug][equals]=kresta-in-the-afternoon&depth=0')).json()).docs[0] as { id: number } | undefined
    expect(kresta, 'run: npx payload run src/seed/networks.ts && SEED_E2E=1 npx payload run src/seed/shows.ts').toBeTruthy()
    const slotRes = await page.request.post('/api/scheduleSlots', { data: { title: 'Kresta in the Afternoon (e2e)', show: kresta!.id, days: ['0', '1', '2', '3', '4', '5', '6'], start: '03:00', end: '04:00', market: 'br', live: false, video: false, pledgeSegment: false } })
    expect(slotRes.ok()).toBe(true)
    const slot = (await slotRes.json()).doc as { id: number }
    const specialRes = await page.request.post('/api/scheduleOverrides', { data: { airs: 'program', date: `${chicagoToday()}T12:00:00.000Z`, start: '04:00', end: '05:00', market: 'br', title: 'E2E special (plan 8)', live: false, video: false, pledgeSegment: false } })
    expect(specialRes.ok()).toBe(true)
    const special = (await specialRes.json()).doc as { id: number }
    try {
      await page.setViewportSize({ width: 1280, height: 900 })
      const table = page.getByRole('table', { name: /typical week of Baton Rouge/ })
      const kr = table.locator('td[data-type="partner"]', { hasText: 'Kresta in the Afternoon (e2e)' })
      // Admin saves expire the schedule cache asynchronously; reload until the new slot is served.
      await expect(async () => {
        await page.goto('/schedule?market=br&view=grid')
        await expect(kr).toHaveCount(1, { timeout: 1000 })
      }).toPass({ timeout: 15000 })
      await expect(kr).toHaveAttribute('colspan', '7')
      await expect(kr).toHaveAttribute('rowspan', '2')
      await expect(kr).toContainText('Partner network program')
      await expect(kr).toHaveCSS('background-color', 'rgb(223, 242, 254)')
      await expect(table.getByText('E2E special (plan 8)')).toHaveCount(0) // the typical week has no specials
      const box = page.getByRole('region', { name: /^Special programming this week/ })
      await expect(box.getByRole('listitem').filter({ hasText: 'E2E special (plan 8)' })).toHaveText(/^E2E special \(plan 8\), (Sun|Mon|Tue|Wed|Thu|Fri|Sat) 4:00 am$/)
    } finally {
      await page.request.delete(`/api/scheduleSlots/${slot.id}`)
      await page.request.delete(`/api/scheduleOverrides/${special.id}`)
    }
  })
})
