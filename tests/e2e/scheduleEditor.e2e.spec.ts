import { expect, test } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')
test.describe.configure({ mode: 'serial' })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))
const name = `E2E airtime show ${Date.now()}`
// chromium and webkit run in parallel against one DB: give each project its own window so the overlap check never trips across them.
const slot = () => (test.info().project.name === 'webkit' ? { start: '02:30', end: '03:00' } : { start: '02:00', end: '02:30' })

// Failed runs must not leave fixtures behind: delete every E2E show (as the editor, who may delete shows).
test.afterAll(async ({ browser, baseURL }) => {
  const context = await browser.newContext()
  try {
    await addLabCookie(context, baseURL)
    const page = await context.newPage()
    await signIn(page, 'editor')
    const shows = await (await page.request.get(`/api/shows?where[name][like]=${encodeURIComponent('E2E airtime show')}&depth=0&limit=100`)).json()
    for (const s of shows.docs ?? []) await page.request.delete(`/api/shows/${s.id}`)
  } finally {
    await context.close()
  }
})

test('Add airtime → + New show…: the show exists, hidden, with that airtime on the calendar', async ({ page }) => {
  await signIn(page, 'editor')
  await page.goto('/admin/schedule?market=br')
  await page.getByRole('button', { name: 'Add airtime' }).click()
  const d = page.getByRole('dialog', { name: 'Add airtime' })
  await d.getByLabel('Show').selectOption('new')
  await d.getByLabel('Name').fill(name)
  await d.getByRole('radio', { name: 'CCM' }).check()
  await d.getByRole('checkbox', { name: 'Sun' }).check()
  await d.getByLabel('Start').selectOption(slot().start)
  await d.getByLabel('End').selectOption(slot().end)
  await d.getByRole('button', { name: 'Save' }).click()
  await expect(d).toBeHidden()
  await expect(page.getByRole('button', { name }).first()).toBeVisible()
  const shows = await (await page.request.get(`/api/shows?where[name][equals]=${encodeURIComponent(name)}&depth=0`)).json()
  expect(shows.docs[0]).toMatchObject({ visible: false, producedBy: 'ccm' })
  expect(shows.docs[0].airtimes).toHaveLength(1)
})

test('an overlapping airtime is refused with the other show named', async ({ page }) => {
  await signIn(page, 'editor')
  await page.goto('/admin/schedule?market=br')
  await page.getByRole('button', { name: 'Add airtime' }).click()
  const d = page.getByRole('dialog', { name: 'Add airtime' })
  await d.getByLabel('Show').selectOption({ label: 'Wake Up!' })
  await d.getByRole('checkbox', { name: 'Sun' }).check()
  await d.getByLabel('Start').selectOption(slot().start)
  await d.getByLabel('End').selectOption(slot().end)
  await d.getByRole('button', { name: 'Save' }).click()
  await expect(d.getByRole('alert')).toContainText(`Overlaps ${name}`)
})

test('edit to Encore shows "(Encore)", then delete the airtime and the show', async ({ page }) => {
  await signIn(page, 'editor')
  await page.goto('/admin/schedule?market=br')
  await page.getByRole('button', { name }).first().click()
  await page.getByRole('dialog', { name }).getByRole('button', { name: 'Edit' }).click()
  const d = page.getByRole('dialog', { name: `Edit airtime · ${name}` })
  await d.getByRole('checkbox', { name: 'Encore' }).check()
  await d.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('button', { name: `${name} (Encore)` }).first()).toBeVisible()
  await page.getByRole('button', { name: `${name} (Encore)` }).first().click()
  await page.getByRole('button', { name: 'Delete this airtime' }).click()
  await page.getByRole('dialog', { name: 'Delete this airtime?' }).getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('button', { name: `${name} (Encore)` })).toHaveCount(0)
})
