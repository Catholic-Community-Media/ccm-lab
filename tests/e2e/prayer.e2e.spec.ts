import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

// Lab only: needs the /prayer page from the seed (npx payload run via .superpowers/.../p10.sh) and the /ask-for-prayer alias.
test.skip(!process.env.PLAYWRIGHT_BASE_URL, 'PLAYWRIGHT_BASE_URL not set (lab only)')
test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')
test.describe.configure({ mode: 'serial' })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

const stamp = Date.now()
const first = `E2E${stamp}`
const listed = `${first} R.`
const THANKS = 'Thank you — we’ll pray for your intention.'
const LINK_MESSAGE = 'Please remove web addresses from your request.'
const PRIVATE_TEXT = `e2e-private-${stamp}`
let originalPause = false

/** A signed-in admin page in its own context (for beforeAll/afterAll, which get no `page`). */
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

async function setPause(page: Page, pauseAll: boolean) {
  const r = await page.request.post('/api/globals/prayerSettings', { data: { pauseAll } })
  expect(r.ok(), `set pauseAll: ${r.status()}`).toBeTruthy()
}

async function fillForm(page: Page, request: string) {
  const main = page.locator('main')
  await main.getByLabel('First name').fill(first)
  await main.getByLabel('Last name').fill('Robichaux')
  await main.getByLabel('Prayer request').fill(request)
  await page.waitForTimeout(3600) // the 3-second minimum fill time
}

test.beforeAll(async ({ browser, baseURL }) => {
  await withAdmin(browser, baseURL, async (page) => {
    const r = await page.request.get('/api/globals/prayerSettings')
    expect(r.ok(), `read prayerSettings: ${r.status()}`).toBeTruthy()
    originalPause = !!(await r.json()).pauseAll
    await setPause(page, true) // so e2e submissions email nobody
  })
})

test.afterAll(async ({ browser, baseURL }) => {
  await withAdmin(browser, baseURL, async (page) => {
    const found = await page.request.get(`/api/intentions?where%5BfirstName%5D%5Blike%5D=E2E&limit=200&depth=0`)
    if (found.ok()) {
      const docs = ((await found.json()).docs ?? []) as { id: number; firstName?: string }[]
      for (const d of docs.filter((x) => x.firstName?.startsWith('E2E'))) await page.request.delete(`/api/intentions/${d.id}`)
    }
    const priv = await page.request.get(`/api/intentions?where%5Bintention%5D%5Blike%5D=${PRIVATE_TEXT}&limit=10&depth=0`)
    if (priv.ok()) for (const d of ((await priv.json()).docs ?? []) as { id: number }[]) await page.request.delete(`/api/intentions/${d.id}`)
    await setPause(page, originalPause)
  })
})

test('/ask-for-prayer lands on /prayer; a visitor sends an intention and it is not listed yet', async ({ page }) => {
  await page.goto('/ask-for-prayer')
  await expect(page).toHaveURL(/\/prayer\/?$/)
  await fillForm(page, 'For my family, e2e test.')
  await page.getByRole('button', { name: 'Send' }).click()
  const thanks = page.getByRole('status').filter({ hasText: THANKS })
  await expect(thanks).toBeVisible()
  await expect(thanks).toBeFocused()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Recent intentions' })).toBeVisible()
  await expect(page.locator('main')).not.toContainText(listed)
  await expect(page.locator('main')).not.toContainText('Robichaux')
})

test('a web address in the request is refused and the form stays', async ({ page }) => {
  await page.goto('/prayer')
  await fillForm(page, 'please see example.com for details')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText(LINK_MESSAGE)).toBeVisible()
  await expect(page.locator('main').getByLabel('Prayer request')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send' })).toBeEnabled()
})

test('Anonymous + "don\u2019t share my name" saves no name at all', async ({ page }) => {
  await page.goto('/prayer')
  const main = page.locator('main')
  const box = main.getByLabel('Don’t share my name with anyone — not even our prayer team.')
  await expect(box).toHaveCount(0)
  await fillForm(page, `For a private intention, ${PRIVATE_TEXT}.`)
  await main.getByLabel('How should we show your name in the list?').selectOption('anonymous')
  await expect(main.getByText('Our prayer team will still see your first name and last initial.')).toBeVisible()
  await box.check()
  const r = await new AxeBuilder({ page }).include('main').analyze()
  expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByRole('status').filter({ hasText: THANKS })).toBeVisible()
  await signIn(page, 'admin')
  const found = await page.request.get(`/api/intentions?where%5Bintention%5D%5Blike%5D=${PRIVATE_TEXT}&limit=10&depth=0`)
  expect(found.ok()).toBeTruthy()
  const docs = (await found.json()).docs as { firstName?: string | null; lastName?: string | null; display: string }[]
  expect(docs).toHaveLength(1)
  expect(docs[0]).toMatchObject({ display: 'anonymous' })
  expect(docs[0].firstName ?? '').toBe('')
  expect(docs[0].lastName ?? '').toBe('')
})

test('admin sees the row with the full name and approves it', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/admin/prayer?range=today')
  const row = page.locator('tr[data-intention]').filter({ hasText: `${first} Robichaux` })
  await expect(row).toHaveCount(1)
  await expect(row.locator('.prayer-admin__chip')).toHaveText('New')
  await row.getByRole('button', { name: 'Approve' }).click()
  await expect(row.locator('.prayer-admin__chip')).toHaveText('Approved')
})

test('the approved name shows on /prayer as first name + last initial, never the surname', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/prayer')
  await expect(async () => {
    await page.reload()
    await expect(page.locator('.blk-prayer__recent')).toContainText(listed, { timeout: 4000 })
  }).toPass({ timeout: 80_000, intervals: [4000, 5000, 5000] }) // the recent list is cached ~60 s
  await expect(page.locator('body')).not.toContainText('Robichaux')
})

test('the .xlsx download needs a staff sign-in', async ({ page, browser, baseURL }) => {
  await signIn(page, 'admin')
  const ok = await page.request.get('/api/prayer/xlsx?range=today')
  expect(ok.status()).toBe(200)
  expect(ok.headers()['content-type']).toContain('spreadsheetml.sheet')
  const anon = await browser.newContext({ baseURL })
  try {
    await addLabCookie(anon, baseURL)
    const r = await anon.request.get('/api/prayer/xlsx?range=today')
    expect(r.status()).toBe(401)
  } finally {
    await anon.close()
  }
})

test('the print page lists the intention, hides the Print button on paper, and opens no dialog', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __prints: number }).__prints = 0
    window.print = () => { (window as unknown as { __prints: number }).__prints++ }
  })
  await signIn(page, 'admin')
  await page.goto('/admin/prayer/print?range=today')
  await expect(page.locator('.prayer-print__list')).toContainText(first)
  const btn = page.locator('.prayer-print__btn')
  await expect(btn).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as unknown as { __prints: number }).__prints)).toBeGreaterThan(0) // PrintNow fired the stub
  await page.emulateMedia({ media: 'print' })
  await expect(btn).toBeHidden()
})

test('the prayer page passes axe', async ({ page }) => {
  await page.goto('/prayer')
  await expect(page.getByRole('heading', { name: 'Recent intentions' })).toBeVisible()
  const r = await new AxeBuilder({ page }).include('main').analyze()
  expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
})
