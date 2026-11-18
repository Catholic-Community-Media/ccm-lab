import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

// The launch-pages test needs the forms seed: npx payload run src/seed/forms.ts (see deploy/DEPLOY.md).
test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')
test.describe.configure({ mode: 'serial' })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

const remote = !!process.env.PLAYWRIGHT_BASE_URL
let formId = 0
let pageUrl = ''
const stamp = Date.now()

async function api(page: Page, method: 'post' | 'delete', path: string, data?: unknown) {
  const r = await page.request[method](path, data ? { data } : undefined)
  expect(r.ok(), `${method} ${path}: ${r.status()}`).toBeTruthy()
  return r.json()
}

test('set up: a form on a page', async ({ page }) => {
  await signIn(page, 'admin')
  const form = await api(page, 'post', '/api/forms', {
    title: `E2E form ${stamp}`, submitButtonLabel: 'Send',
    confirmationMessage: { root: { type: 'root', version: 1, direction: null, format: '', indent: 0, children: [{ type: 'paragraph', version: 1, direction: null, format: '', indent: 0, textFormat: 0, children: [{ type: 'text', version: 1, text: 'Thanks, E2E!', format: 0, detail: 0, mode: 'normal', style: '' }] }] } },
    // The lab sends real email; remote runs use no recipients so nothing bounces into website@.
    recipients: remote ? [] : [{ email: 'e2e-recipient@example.test' }],
    fields: [
      { blockType: 'text', name: 'name', label: 'Name', required: true },
      { blockType: 'email', name: 'email', label: 'Email', required: true },
      { blockType: 'address', name: 'mail', label: 'Mailing address' },
      { blockType: 'textarea', name: 'message', label: 'Message', required: true },
    ],
  })
  formId = form.doc.id
  pageUrl = `e2e-form-${stamp}`
  const created = await api(page, 'post', '/api/pages', { kind: 'page', menuLabel: 'E2E form', name: 'E2E form', url: pageUrl, state: 'hidden', _status: 'published' })
  // The layout is only writable through the editor's save endpoint.
  await api(page, 'post', '/api/page-editor/save', {
    target: { kind: 'page', id: created.doc.id }, base: created.doc.updatedAt, publish: true,
    layout: { root: { props: {} }, content: [{ type: 'Form', props: { id: `Form-${stamp}`, form: { id: formId, title: `E2E form ${stamp}` }, heading: 'Write to us', width: 'normal' } }], zones: {} },
  })
})

test('a visitor sends the form and sees the thank-you, focused', async ({ page }) => {
  await page.goto(`/${pageUrl}`)
  await expect(page.getByRole('heading', { name: 'Write to us' })).toBeVisible()
  await page.locator('main').getByLabel('Name').fill('Jane Smith')
  await page.locator('main').getByLabel('Email').fill('jane@example.com')
  await page.locator('main').getByLabel('Street address').fill('1 Main St')
  await page.locator('main').getByLabel('City').fill('Baton Rouge')
  await expect(page.locator('main').getByLabel('State')).toHaveValue('LA')
  await page.locator('main').getByLabel('ZIP').fill('70801')
  await page.locator('main').getByLabel('Message').fill('Hello from e2e')
  await page.waitForTimeout(3100) // the 3-second minimum
  await page.getByRole('button', { name: 'Send' }).click()
  const thanks = page.getByRole('status')
  await expect(thanks).toHaveText('Thanks, E2E!')
  await expect(thanks).toBeFocused()
})

test('server errors appear on the fields', async ({ page }) => {
  await page.goto(`/${pageUrl}`)
  await page.locator('main').getByLabel('Name').fill('Jane')
  await page.locator('main').getByLabel('Email').fill('jane@example.com')
  await page.locator('main').getByLabel('Street address').fill('1 Main St') // started address with a bad ZIP and no city
  await page.locator('main').getByLabel('ZIP').fill('12')
  await page.locator('main').getByLabel('Message').fill('x')
  await page.waitForTimeout(3100)
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText('Please enter a 5-digit ZIP code.')).toBeVisible()
  await expect(page.locator('main').getByLabel('City')).toHaveAttribute('aria-invalid', 'true')
})

test('a too-fast submission is dropped silently (thank-you shown, nothing stored)', async ({ page, browser, baseURL }) => {
  await page.goto(`/${pageUrl}`)
  await page.locator('main').getByLabel('Name').fill('Speedy Bot')
  await page.locator('main').getByLabel('Email').fill('bot@example.com')
  await page.locator('main').getByLabel('Message').fill('fast')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByRole('status')).toBeVisible()
  const ctx = await browser.newContext({ baseURL })
  const admin = await ctx.newPage()
  await signIn(admin, 'admin')
  const subs = await (await admin.request.get(`/api/form-submissions?where[form][equals]=${formId}&depth=0&limit=50`)).json()
  expect(subs.docs.some((d: { submissionData: { value: string }[] }) => d.submissionData.some((r) => r.value === 'Speedy Bot'))).toBe(false)
  const jane = subs.docs.find((d: { submissionData: { value: string }[] }) => d.submissionData.some((r) => r.value === 'Jane Smith'))
  expect(jane.emailStatus).toBe(remote ? 'skipped' : 'notConfigured') // dev has no SMTP_PASS
  await ctx.close()
})

test('the form passes axe and works at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`/${pageUrl}`)
  const r = await new AxeBuilder({ page }).include('main').analyze()
  expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
  const zip = await page.locator('main').getByLabel('ZIP').boundingBox()
  const city = await page.locator('main').getByLabel('City').boundingBox()
  expect(zip!.y).toBeGreaterThan(city!.y) // stacked
})

test('Responses: table, search, sort, side panel, download', async ({ page }) => {
  await signIn(page, 'editor')
  await page.goto(`/admin/forms/responses?form=${formId}`)
  await expect(page.getByRole('heading', { name: 'Responses', level: 1 })).toBeVisible()
  const table = page.getByRole('region', { name: 'Responses table' })
  await expect(table.getByRole('cell', { name: 'Jane Smith' })).toBeVisible()
  await expect(table.getByRole('cell', { name: '1 Main St, Baton Rouge, LA 70801' })).toBeVisible()
  await page.getByLabel('Search responses').fill('no-such-thing')
  await expect(page.getByText('0 responses')).toBeVisible()
  await page.getByLabel('Search responses').fill('')
  await table.getByRole('button', { name: 'Name' }).click()
  // aria-sort is only valid on the column header itself, not on the button inside it.
  await expect(table.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', /ascending|descending/)
  await table.getByRole('row').filter({ hasText: 'Jane Smith' }).getByRole('button').first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Hello from e2e')).toBeVisible()
  await expect(dialog.getByText(remote ? 'Not emailed — this form had no recipients' : 'Not emailed — email isn’t set up yet')).toBeVisible()
  await page.keyboard.press('Escape')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download Excel (.xlsx)' }).click()])
  expect(download.suggestedFilename()).toMatch(/^e2e-form-\d+-responses-\d{4}-\d{2}-\d{2}\.xlsx$/)
})

test('Responses in dark mode and at phone width', async ({ page }) => {
  await signIn(page, 'editor')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`/admin/forms/responses?form=${formId}`)
  await expect(page.getByRole('list').getByText('Jane Smith')).toBeVisible()
  await page.screenshot({ path: '.superpowers/sdd/2026-11-17-ccm-lab-03-forms/responses-dark-390.png', fullPage: true })
})

test('volunteers and events staff cannot open Responses or download', async ({ page }) => {
  await signIn(page, 'events')
  expect((await page.request.get(`/api/form-responses/xlsx?form=${formId}`)).status()).toBe(403)
  expect((await page.request.get(`/api/form-submissions?limit=1`)).status()).toBe(403)
})

test('Responses: an editor selects and deletes, with a confirm (Cancel keeps it)', async ({ page }) => {
  await signIn(page, 'editor')
  const form = await (await page.request.get(`/api/forms/${formId}?depth=0`)).json()
  expect(form.keepResponses).toBe('1y')
  await page.goto(`/admin/forms/responses?form=${formId}`)
  const table = page.getByRole('region', { name: 'Responses table' })
  await expect(table.getByRole('cell', { name: 'Jane Smith' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Delete selected/ })).toHaveCount(0)
  await page.getByLabel('Select all shown responses').check()
  await page.getByRole('button', { name: 'Delete selected (1)' }).click()
  const confirm = page.getByRole('dialog', { name: 'Delete 1 response?' })
  await expect(confirm.getByText('This can’t be undone. The emails in Gmail stay.')).toBeVisible()
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await expect(confirm).toBeHidden()
  await expect(table.getByRole('cell', { name: 'Jane Smith' })).toBeVisible()
  // Single delete from the side panel.
  await table.getByRole('row').filter({ hasText: 'Jane Smith' }).getByRole('button').first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete this response' }).click()
  await page.getByRole('dialog', { name: 'Delete 1 response?' }).getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByText('No responses yet.')).toBeVisible()
  const left = await (await page.request.get(`/api/form-submissions?where[form][equals]=${formId}&depth=0&limit=5`)).json()
  expect(left.totalDocs).toBe(0)
})

test('clean up', async ({ page }) => {
  await signIn(page, 'admin')
  const pages = await (await page.request.get(`/api/pages?where[url][equals]=${pageUrl}&depth=0&limit=5`)).json()
  for (const d of pages.docs) await api(page, 'delete', `/api/pages/${d.id}`)
  await api(page, 'delete', `/api/form-submissions?where[form][equals]=${formId}`)
  await api(page, 'delete', `/api/forms/${formId}`)
})

test('the launch pages show their forms', async ({ page }) => {
  await page.goto('/underwriting')
  await expect(page.locator('main').getByText('Sponsorship of Catholic Community Media')).toBeVisible()
  await expect(page.getByLabel('Business / organization')).toBeVisible()
  await expect(page.getByLabel('Markets of interest')).toBeVisible()
  await page.goto('/contact')
  await expect(page.getByLabel('Subject')).toBeVisible()
})
