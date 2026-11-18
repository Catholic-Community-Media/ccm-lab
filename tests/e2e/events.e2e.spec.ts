import { expect, test, type Browser, type Page } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

// Lab only (Plan 11). Run with --workers=1. The public-feed check needs no login; the rest needs the e2e-admin user.
test.skip(!process.env.PLAYWRIGHT_BASE_URL, 'PLAYWRIGHT_BASE_URL not set (lab only)')
test.describe.configure({ mode: 'serial' })

const stamp = Date.now()
const TITLE = `E2E Gala ${stamp}`
const SUBMITTED = `E2E Submitted ${stamp}`
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
const created: number[] = []
let slug = ''

const chicagoIso = (daysAhead: number, hour: number) => {
  // Good enough for the test: Chicago is UTC-6 in winter, UTC-5 in summer; the page shows whatever we stored.
  const d = new Date(Date.now() + daysAhead * 86_400_000)
  d.setUTCHours(hour + 6, 0, 0, 0)
  return d.toISOString()
}
const ymOf = (iso: string) => iso.slice(0, 7)

async function withAdmin<T>(browser: Browser, baseURL: string | undefined, fn: (page: Page) => Promise<T>): Promise<T> {
  const context = await browser.newContext({ baseURL })
  try {
    await addLabCookie(context, baseURL)
    const page = await context.newPage()
    await signIn(page, 'admin')
    return await fn(page)
  } finally {
    await context.close()
  }
}

test('the subscribe feed is open without the lab passcode', async ({ request }) => {
  const r = await request.get('/events.ics')
  expect(r.status()).toBe(200)
  expect(r.headers()['content-type']).toContain('text/calendar')
  expect(await r.text()).toContain('BEGIN:VCALENDAR')
  expect((await request.get('/events', { maxRedirects: 0 })).status()).not.toBe(200)
})

test('range endpoint refuses more than 62 days', async ({ request }) => {
  expect((await request.get('/api/event-calendar/range?from=2026-01-01&to=2026-04-01')).status()).toBe(400)
  expect((await request.get('/api/event-calendar/range?from=2026-12-01&to=2027-01-01')).status()).toBe(200)
})

test.describe('with an admin login', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')
  const start = chicagoIso(5, 19)
  const end = chicagoIso(5, 21)

  test.beforeAll(async ({ browser, baseURL }) => {
    await withAdmin(browser, baseURL, async (page) => {
      const r = await page.request.post('/api/events', { data: { title: TITLE, kind: 'ccm', status: 'published', start, end, location: 'E2E Hall', city: 'Baton Rouge', state: 'LA' } })
      expect(r.ok(), `create: ${r.status()}`).toBeTruthy()
      const doc = (await r.json()).doc as { id: number; slug: string }
      created.push(doc.id)
      slug = doc.slug
    })
  })

  test.afterAll(async ({ browser, baseURL }) => {
    await withAdmin(browser, baseURL, async (page) => {
      const found = await page.request.get(`/api/events?where[title][like]=${encodeURIComponent(String(stamp))}&limit=50&depth=0`)
      const ids = new Set([...created, ...((await found.json()).docs as { id: number }[]).map((d) => d.id)])
      for (const id of ids) await page.request.delete(`/api/events/${id}`)
    })
  })

  test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

  test('/events lists it, /calendar shows it in the month grid, chips and switch keep kind', async ({ page }) => {
    await page.goto(`/events?month=${ymOf(start)}`)
    await expect(page.getByRole('link', { name: TITLE })).toBeVisible()
    await page.getByRole('navigation', { name: 'Which events' }).getByRole('link', { name: 'Community' }).click()
    await expect(page).toHaveURL(/kind=community/)
    await expect(page.getByRole('link', { name: TITLE })).toHaveCount(0)
    await page.getByRole('navigation', { name: 'View' }).getByRole('link', { name: 'Month' }).click()
    await expect(page).toHaveURL(/\/calendar\?.*kind=community/)
    await page.goto(`/calendar?month=${ymOf(start)}&kind=ccm`)
    await expect(page.locator('.fc-event', { hasText: TITLE })).toBeVisible()
  })

  test('event page: badge, add to calendar; anonymous create is refused', async ({ page }) => {
    await page.goto(`/events/${slug}`)
    await expect(page.getByRole('heading', { level: 1, name: TITLE })).toBeVisible()
    await expect(page.getByText('Hosted by Catholic Community Media')).toBeVisible()
    const ics = await page.request.get(`/api/event-calendar/ics/${slug}`)
    expect(ics.headers()['content-type']).toContain('text/calendar')
    expect((await page.request.post('/api/events', { data: { title: 'x' } })).status()).toBe(403)
  })

  test('Submit an event → draft with a private submitter and file', async ({ page, browser, baseURL }) => {
    await page.goto('/events/submit')
    const main = page.locator('main')
    await main.getByLabel('First name').fill('E2E')
    await main.getByLabel('Last name').fill('Tester')
    await main.getByLabel('Email').fill('e2e@example.test')
    await main.getByLabel('Event title').fill(SUBMITTED)
    await main.getByLabel('Location').fill('E2E Church')
    await main.getByLabel('City').fill('New Roads')
    await main.getByLabel('Phone').fill('225-555-0100')
    await main.getByLabel('Start date').fill(start.slice(0, 10))
    await main.getByLabel('End date').fill(start.slice(0, 10))
    await main.getByLabel('Full event description').fill('An e2e event.')
    await main.getByLabel('Image or flyer').setInputFiles({ name: 'flyer.png', mimeType: 'image/png', buffer: PNG })
    await page.waitForTimeout(3500) // the 3-second minimum
    await main.getByRole('button', { name: 'Submit event' }).click()
    await expect(page.getByRole('status')).toContainText('Thank you! We’ll review your event and add it to the calendar.')

    const anon = await page.request.get(`/api/events?where[title][equals]=${encodeURIComponent(SUBMITTED)}&depth=0`)
    expect(((await anon.json()).docs as unknown[]).length).toBe(0) // drafts aren't public
    await withAdmin(browser, baseURL, async (admin) => {
      const r = await admin.request.get(`/api/events?where[title][equals]=${encodeURIComponent(SUBMITTED)}&depth=0`)
      const [doc] = (await r.json()).docs as { id: number; status: string; source: string; submittedFile: number | null; submitter: { email: string } }[]
      created.push(doc.id)
      expect(doc).toMatchObject({ status: 'draft', source: 'submission', submitter: { email: 'e2e@example.test' } })
      expect(doc.submittedFile).toBeTruthy()
      const dslug = ((await (await admin.request.get(`/api/events/${doc.id}?depth=0`)).json()) as { slug: string }).slug
      expect((await page.goto(`/events/${dslug}`))?.status()).toBe(404) // a draft (not annual) has no public page
      expect((await page.request.get(`/api/eventFiles/${doc.submittedFile}`)).ok()).toBeFalsy()
    })
  })

  test('admin calendar loads; a stale move is refused; a weekly "this event" move splits it', async ({ browser, baseURL }) => {
    await withAdmin(browser, baseURL, async (admin) => {
      await admin.goto('/admin/events')
      await expect(admin.locator('.events-admin .fc')).toBeVisible()
      const s = chicagoIso(7, 9), e = chicagoIso(7, 10)
      const r = await admin.request.post('/api/events', { data: { title: `E2E Weekly ${stamp}`, kind: 'community', status: 'draft', start: s, end: e, repeat: 'weekly', repeatUntil: chicagoIso(35, 12) } })
      const doc = (await r.json()).doc as { id: number; updatedAt: string }
      created.push(doc.id)
      const occ = new Date(Date.parse(s) + 7 * 86_400_000)
      const occurrenceDate = new Date(occ.getTime() - 6 * 3_600_000).toISOString().slice(0, 10)
      const move = { id: doc.id, occurrenceDate, start: new Date(occ.getTime() + 86_400_000).toISOString(), end: new Date(occ.getTime() + 86_400_000 + 3_600_000).toISOString(), allDay: false, mode: 'this' }
      expect((await admin.request.post('/api/event-calendar/move', { data: { ...move, base: 'stale' } })).status()).toBe(409)
      const ok = await admin.request.post('/api/event-calendar/move', { data: { ...move, base: doc.updatedAt } })
      expect(ok.status()).toBe(200)
      const out = (await ok.json()) as { created?: number }
      expect(out.created).toBeTruthy()
      created.push(out.created!)
    })
  })
})
