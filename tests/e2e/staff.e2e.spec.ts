import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

// Needs the staff seed: npx payload run src/seed/staff.ts (see deploy/DEPLOY.md).
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('staff page lists the seeded staff with contact links', async ({ page }) => {
  await page.goto('/staff')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const general = page.getByRole('region', { name: 'General Staff' })
  const david = general.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'David Dawson' }) })
  await expect(david.getByText('President & General Manager')).toBeVisible()
  await expect(david.getByRole('link', { name: '225.448.3754' })).toHaveAttribute('href', 'tel:2254483754')
  await expect(david.getByRole('link', { name: /ddawson@/ })).toHaveAttribute('href', 'mailto:ddawson@catholiccommunityradio.org')
  // No phone → no phone line.
  const gaby = general.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Gaby Smith' }) })
  await expect(gaby.locator('a[href^="tel:"]')).toHaveCount(0)
  const r = await new AxeBuilder({ page }).include('main').analyze()
  expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
})

test.describe('staff directory (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')

  test('a new volunteer appears, then disappears when hidden', async ({ page, browser, baseURL }) => {
    await signIn(page, 'editor')
    const sections = await (await page.request.get('/api/staffSections?where[name][equals]=Volunteers')).json()
    const volunteers = sections.docs[0]
    expect(volunteers, 'Volunteers section is seeded').toBeTruthy()
    const created = await page.request.post('/api/staff', { data: { name: 'E2E Volunteer', title: 'Board operator', section: volunteers.id } })
    expect(created.ok()).toBe(true)
    const id = (await created.json()).doc.id
    try {
      // Next applies a route handler's revalidateTag after the response is sent (waitUntil), so the first /staff
      // right after the API call can still be the cached directory: reload until the change shows.
      const region = page.getByRole('region', { name: 'Volunteers' })
      await expect(async () => {
        await page.goto('/staff')
        await expect(region.getByRole('heading', { name: 'E2E Volunteer' })).toBeVisible({ timeout: 1000 })
      }).toPass({ timeout: 15_000 })
      await expect(region.getByText('Board operator')).toBeVisible()

      expect((await page.request.patch(`/api/staff/${id}`, { data: { visible: false } })).ok()).toBe(true)
      await expect(async () => {
        await page.goto('/staff')
        await expect(page.getByRole('heading', { name: 'E2E Volunteer' })).toHaveCount(0, { timeout: 1000 })
      }).toPass({ timeout: 15_000 })
      // The Volunteers section has nobody else shown, so it's left off.
      await expect(page.getByRole('heading', { level: 2, name: 'Volunteers' })).toHaveCount(0)
      // Visitors can't read hidden people (or their contact details) through the API either.
      const anon = await browser.newContext()
      await addLabCookie(anon, baseURL)
      expect((await anon.request.get('/api/staff?limit=1')).ok()).toBe(true) // past the lab gate
      expect((await anon.request.get(`/api/staff/${id}`)).status()).toBe(404)
      await anon.close()
    } finally {
      await page.request.delete(`/api/staff/${id}`)
    }
  })

  test('a section with people cannot be deleted', async ({ page }) => {
    await signIn(page, 'editor')
    const sections = await (await page.request.get('/api/staffSections?where[name][equals]=General%20Staff')).json()
    const r = await page.request.delete(`/api/staffSections/${sections.docs[0].id}`)
    expect(r.status()).toBe(400)
    expect(JSON.stringify(await r.json())).toContain('Move or delete')
  })
})
