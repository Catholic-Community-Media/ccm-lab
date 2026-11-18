import { expect, test } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'
import { TIME_OPTIONS } from '../../src/lib/schedule/chicago'

test('admin login screen loads', async ({ page }) => {
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin/)
  await expect(page.locator('form')).toBeVisible()
})

// Signed-in admin tests need the users from `E2E_PASSWORD=… npx payload run scripts/ensure-e2e-users.ts`.
const PASSWORD = process.env.E2E_PASSWORD

test.describe('admin schedule (signed in)', () => {
  test.skip(!PASSWORD, 'E2E_PASSWORD not set')

  test('admin: Home has the Schedule tile; calendar lists Wake Up! as a button that opens the airtime panel', async ({ page }) => {
    await signIn(page, 'admin')
    await expect(page.getByRole('region', { name: 'Your tools' }).getByRole('link', { name: /^Schedule/ })).toContainText(/change/)
    await page.goto('/admin/schedule')
    await expect(page.getByRole('heading', { level: 1, name: 'Schedule' })).toBeVisible()
    const wake = page.locator('.sched__item[data-source="local"]', { hasText: 'Wake Up!' }).first()
    await wake.getByRole('button', { name: /Wake Up!/ }).click()
    const panel = page.getByRole('dialog', { name: /Wake Up!/ })
    await expect(panel.getByRole('button', { name: 'Edit' })).toBeVisible()
    await expect(panel.getByRole('button', { name: 'Delete this airtime' })).toBeVisible()
    await expect(panel.getByRole('link', { name: 'Open show' })).toBeVisible()
  })

  for (const role of ['admin', 'editor'] as const) {
    test(`${role}: "Import EWTN now" runs and reports the count (EWTN is never called)`, async ({ page }) => {
      await signIn(page, role)
      await page.goto('/admin/globals/ewtnSchedule')
      await page.route('**/api/schedule/import-ewtn', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, count: 252 }) }))
      const btn = page.getByRole('button', { name: 'Import EWTN now' })
      await expect(btn).toBeVisible()
      await btn.click()
      await expect(page.getByText('Imported 252 programs')).toBeVisible()
    })
  }

  test('editor: the EWTN import page has "Import EWTN now" and reloads to show the new status', async ({ page }) => {
    await signIn(page, 'editor')
    await page.route('**/api/schedule/import-ewtn', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, count: 252 }) }))
    await page.goto('/admin/globals/ewtnSchedule')
    const btn = page.getByRole('button', { name: 'Import EWTN now' })
    await expect(btn).toBeVisible()
    const reloaded = page.waitForEvent('load')
    await btn.click()
    await expect(page.getByText('Imported 252 programs')).toBeVisible()
    await reloaded
    await expect(page.getByRole('button', { name: 'Import EWTN now' })).toBeVisible()
  })

  test('events role: no "Import EWTN now" on the EWTN import page', async ({ page }) => {
    await signIn(page, 'events')
    await page.goto('/admin/globals/ewtnSchedule')
    await expect(page.getByText('Imported nightly at 2:00 AM')).toBeVisible() // the page itself loads (events can read it)
    await expect(page.getByRole('button', { name: 'Import EWTN now' })).toHaveCount(0)
  })

  test('admin: an EWTN item on the calendar has an Override link that pre-fills the special programming form', async ({ page }) => {
    await signIn(page, 'admin')
    await page.goto('/admin/schedule')
    const item = page.locator('.sched__item[data-source="ewtn"]').first()
    await expect(item).toBeVisible()
    const title = (await item.locator('.sched__title').first().innerText()).replace(/\s*(Live|Est\.|Override)\s*$/g, '').trim()
    const link = item.getByRole('link', { name: /^Override / })
    await expect(link).toBeVisible()
    const q = new URL(await link.getAttribute('href') as string, 'http://x').searchParams
    await link.click()
    await expect(page).toHaveURL(/\/admin\/collections\/scheduleOverrides\/create/)
    await expect(page.getByLabel('Title')).toHaveValue(q.get('title')!)
    expect(q.get('title')).toContain(title.split(' ')[0])
    const labelFor = (v: string) => TIME_OPTIONS.find((o) => o.value === v)!.label
    await expect(page.locator('#field-start .rs__single-value')).toHaveText(labelFor(q.get('start')!))
    await expect(page.locator('#field-end .rs__single-value')).toHaveText(labelFor(q.get('end')!))
    await expect(page.locator('#field-market .rs__single-value')).toHaveText(q.get('market') === 'nola' ? 'New Orleans only' : 'Baton Rouge only')
  })

  test('editor: sees the Schedule group, Special programming, and can open the create form', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/admin/schedule')
    await expect(page.getByRole('button', { name: 'Add airtime' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Add special program' })).toBeVisible()
    await expect(page.locator('.sched__legend')).toContainText('Special programming')
    await expect(page.locator('.ccm-nav').getByRole('link', { name: 'Weekly programs' })).toHaveCount(0)
    await expect(page.locator('.ccm-nav').getByRole('link', { name: 'Special programming', exact: true })).toBeVisible()
    await page.goto('/admin/collections/scheduleOverrides')
    await expect(page.getByRole('heading', { level: 1, name: 'Special programming' })).toBeVisible()
  })

  test('events role cannot create schedule slots', async ({ page }) => {
    await signIn(page, 'events')
    await page.goto('/admin/collections/scheduleSlots/create')
    await expect(page.getByLabel('Title')).toHaveCount(0)
    // The calendar view redirects non-editors back to the dashboard, and the nav link is absent.
    await page.goto('/admin/schedule')
    await expect(page).not.toHaveURL(/\/admin\/schedule/)
    await expect(page.locator('.ccm-nav').getByRole('link', { name: 'Schedule', exact: true })).toHaveCount(0)
  })
})

test.describe('secure pages (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'set E2E_PASSWORD (see scripts/ensure-e2e-users.ts)')
  test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

  test('editor sees the staff handbook; events role is asked to sign in', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/secure/staff-handbook')
    await expect(page.getByRole('heading', { level: 1, name: 'Staff Handbook' })).toBeVisible()
    await page.context().clearCookies({ name: 'payload-token' })
    await signIn(page, 'events')
    await page.goto('/secure/staff-handbook')
    await expect(page.getByText('Staff only').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Staff Handbook' })).toHaveCount(0)
  })

  test('events role cannot read other pages or page versions over the REST API', async ({ page }) => {
    await signIn(page, 'events')
    const r = await page.request.get('/api/pages?where[url][equals]=staff-handbook')
    expect(r.status()).toBe(200)
    expect((await r.json()).docs).toHaveLength(0)
    expect((await page.request.get('/api/pages/versions')).status()).toBe(403)
  })
})
