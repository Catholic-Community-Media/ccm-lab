import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { addLabCookie, signIn } from './helpers'
import { addDays, chicagoToday, weekdayOf } from '../../src/lib/schedule/chicago'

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
  // The key lists only the types that appear in the grid.
  const KEY: Record<string, string> = { local: 'Local programs', partner: 'From our partner networks', ewtn: 'EWTN' }
  const present = await table.locator('td[data-type]').evaluateAll((tds) => [...new Set(tds.map((td) => td.getAttribute('data-type')))])
  await expect(page.getByRole('list', { name: 'Key' }).getByRole('listitem')).toHaveText(['local', 'partner', 'ewtn'].filter((t) => present.includes(t)).map((t) => KEY[t]))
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

test('the grid region is keyboard-focusable and axe-clean at 768 and 800 px (where it can scroll)', async ({ page }) => {
  for (const width of [768, 800]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/schedule?market=br&view=grid')
    const region = page.getByRole('region', { name: 'Weekly program grid' })
    await expect(region).toHaveAttribute('tabindex', '0')
    await region.focus()
    await expect(region).toBeFocused()
    expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
    }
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

  test('a partner-network weekly program is sky, a special this week is in the box and not in the grid', async ({ page }, testInfo) => {
    // Per-project window (04:00–05:00 chromium, 05:00–06:00 webkit) so parallel projects never overlap each other or the scheduleEditor fixtures.
    const [kStart, kEnd] = testInfo.project.name === 'webkit' ? ['05:00', '06:00'] : ['04:00', '05:00']
    await signIn(page, 'admin')
    const kresta = (await (await page.request.get('/api/shows?where[slug][equals]=kresta-in-the-afternoon&depth=0')).json()).docs[0] as { id: number; updatedAt: string } | undefined
    expect(kresta, 'run: npx payload run src/seed/networks.ts && SEED_E2E=1 npx payload run src/seed/shows.ts').toBeTruthy()
    const addRes = await page.request.post('/api/schedule/airtime', { data: { op: 'add', showId: kresta!.id, base: kresta!.updatedAt, airtime: { days: ['0', '1', '2', '3', '4', '5', '6'], start: kStart, end: kEnd, market: 'br', live: false, video: false, pledgeSegment: false, encore: false } } })
    expect(addRes.ok()).toBe(true)
    const specialRes = await page.request.post('/api/scheduleOverrides', { data: { airs: 'program', date: `${chicagoToday()}T12:00:00.000Z`, start: '04:00', end: '05:00', market: 'br', title: 'E2E special (plan 8)', live: false, video: false, pledgeSegment: false } })
    expect(specialRes.ok()).toBe(true)
    const special = (await specialRes.json()).doc as { id: number }
    try {
      await page.setViewportSize({ width: 1280, height: 900 })
      const table = page.getByRole('table', { name: /typical week of Baton Rouge/ })
      const kr = table.locator('td[data-type="partner"]', { hasText: 'Kresta in the Afternoon' })
      // Admin saves expire the schedule cache asynchronously; reload until the new slot is served.
      await expect(async () => {
        await page.goto('/schedule?market=br&view=grid')
        await expect(kr).toHaveCount(1, { timeout: 1000 })
      }).toPass({ timeout: 15000 })
      await expect(kr).toHaveAttribute('colspan', '7')
      await expect(kr).toHaveAttribute('rowspan', '2')
      await expect(kr).toContainText('Partner network program')
      await expect(kr).toHaveCSS('background-color', 'rgb(223, 242, 254)')
      await expect(kr).toHaveCSS('border-left-width', '3px') // the non-colour cue
      await expect(table.getByText('E2E special (plan 8)')).toHaveCount(0) // the typical week has no specials
      const box = page.getByRole('region', { name: /^Special programming this week/ })
      await expect(box.getByRole('listitem').filter({ hasText: 'E2E special (plan 8)' })).toHaveText(/^E2E special \(plan 8\), (Sun|Mon|Tue|Wed|Thu|Fri|Sat) 4:00 am$/)
    } finally {
      // Remove the airtime added above: a fresh read gives the row id and the current updatedAt.
      const fresh = (await (await page.request.get(`/api/shows/${kresta!.id}?depth=0`)).json()) as { updatedAt: string; airtimes?: { id: string; start: string; end: string; market: string }[] }
      const row = (fresh.airtimes ?? []).find((a) => a.start === kStart && a.end === kEnd && a.market === 'br')
      if (row) await page.request.post('/api/schedule/airtime', { data: { op: 'delete', showId: kresta!.id, base: fresh.updatedAt, rowId: row.id } })
      await page.request.delete(`/api/scheduleOverrides/${special.id}`)
    }
  })
})

const SHOTS = '.superpowers/sdd/2026-11-16-ccm-lab-08-program-guide-grid'
const LETTER = { width: 739, height: 979 } // 8.5 × 11 in less 0.4 in margins, at 96 dpi
const pageCount = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) ?? []).length

for (const market of ['br', 'nola'] as const) {
  test(`print (${market}): chrome hidden, horizontal logo, colour types, one letter page`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'page.pdf is Chromium-only')
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`/schedule?market=${market}`) // By day: printing still gives the grid
    await page.emulateMedia({ media: 'print' })
    await page.setViewportSize(LETTER)
    for (const sel of ['.site-header', '.footer-top', '.site-footer', 'section.player', '.schedule > h1', '.schedule__controls', '.schedule__day', '.guide__actions', '.guide__lede']) {
      await expect(page.locator(sel).first(), sel).toBeHidden()
    }
    const logo = page.locator('img.guide__logo')
    await expect(logo).toBeVisible()
    await expect(logo).toHaveAttribute('src', '/brand/ccm-logo-horizontal-black.svg')
    await expect(page.locator('.guide__title')).toHaveText(market === 'br' ? 'Baton Rouge program guide' : 'New Orleans program guide')
    await expect(page.locator('.guide__note')).toHaveText('All times Central · Schedule subject to change')
    await expect(page.locator('.guide__printed')).toHaveText(/^catholiccommunityradio\.org\/schedule · Printed [A-Z][a-z]+ \d{1,2}, \d{4}$/)
    const local = page.locator('.guide__table td[data-type="local"]').first()
    await expect(local).toHaveCSS('background-color', 'rgb(253, 243, 196)')
    expect(await local.evaluate((el) => { const s = getComputedStyle(el); return s.getPropertyValue('print-color-adjust') || s.getPropertyValue('-webkit-print-color-adjust') })).toBe('exact')
    const fit = await page.evaluate(() => {
      const g = document.querySelector('.guide') as HTMLElement
      return { overflow: g.scrollHeight - g.clientHeight, doc: document.documentElement.scrollHeight }
    })
    expect(fit.overflow).toBeLessThanOrEqual(1)
    expect(fit.doc).toBeLessThanOrEqual(LETTER.height)
    await page.screenshot({ path: `${SHOTS}/print-${market}.png`, fullPage: true })
    const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true, printBackground: true, path: `${SHOTS}/program-guide-${market}.pdf` })
    expect(pageCount(pdf)).toBe(1)
  })
}

test.describe('print with specials (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')

  for (const count of [8, 20]) test(`${count} specials this week still print on one page`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'page.pdf is Chromium-only')
    await signIn(page, 'admin')
    const today = chicagoToday()
    const monday = addDays(today, -((weekdayOf(today) + 6) % 7))
    const ids: number[] = []
    try {
      for (let i = 0; i < count; i++) {
        const r = await page.request.post('/api/scheduleOverrides', { data: {
          airs: 'program', date: `${addDays(monday, i % 7)}T12:00:00.000Z`, start: `${String(i % 12).padStart(2, '0')}:00`, end: `${String((i % 12) + 1).padStart(2, '0')}:30`,
          market: 'br', title: `E2E print special ${i + 1} with a longer title`, live: false, video: false, pledgeSegment: false,
        } })
        expect(r.ok()).toBe(true)
        ids.push(((await r.json()).doc as { id: number }).id)
      }
      await page.setViewportSize({ width: 1280, height: 900 })
      await expect(async () => {
        await page.goto('/schedule?market=br&view=grid')
        await expect(page.getByRole('region', { name: /^Special programming this week/ }).getByRole('listitem').filter({ hasText: 'E2E print special' })).toHaveCount(count, { timeout: 2000 })
      }).toPass({ timeout: 30_000 })
      await page.emulateMedia({ media: 'print' })
      await page.setViewportSize(LETTER)
      const gap = await page.evaluate(() => (document.querySelector('.guide__key') as HTMLElement).getBoundingClientRect().top - (document.querySelector('.guide__table') as HTMLElement).getBoundingClientRect().bottom)
      expect(gap, 'the grid must not run into the key').toBeGreaterThanOrEqual(0)
      const printed = page.locator('.guide__specials li:visible')
      await expect(printed).toHaveCount(Math.min(count, 13)) // 12 + the "+N more" line when capped
      if (count > 12) await expect(page.locator('.guide__more')).toHaveText('+8 more at catholiccommunityradio.org/schedule')
      else await expect(page.locator('.guide__more')).toHaveCount(0)
      await page.screenshot({ path: `${SHOTS}/print-br-specials${count === 8 ? '' : `-${count}`}.png`, fullPage: true })
      const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true, printBackground: true, path: `${SHOTS}/program-guide-br-specials${count === 8 ? '' : `-${count}`}.pdf` })
      expect(pageCount(pdf)).toBe(1)
    } finally {
      for (const id of ids) await page.request.delete(`/api/scheduleOverrides/${id}`)
    }
  })
})
