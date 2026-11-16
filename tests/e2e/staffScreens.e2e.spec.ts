import { expect, test } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

const SHOTS = '.superpowers/sdd/2026-11-16-ccm-lab-07c-staff-admin'

test.describe('staff screens (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')

  test('Show pages: Home tile → list of visible shows with status → Edit page opens the show in the editor', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const show = (await (await page.request.get('/api/shows?where[slug][equals]=wake-up&depth=0')).json()).docs[0] as { id: number; name: string }
    await page.getByRole('region', { name: 'Your tools' }).getByRole('link', { name: /^Show pages/ }).click()
    await expect(page).toHaveURL(/\/admin\/show-pages$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Show pages' })).toBeVisible()
    const row = page.getByRole('list', { name: 'Shows' }).getByRole('listitem').filter({ hasText: show.name })
    await expect(row).toContainText(/Has extras|Empty/)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.screenshot({ path: `${SHOTS}/show-pages-dark.png`, fullPage: true })
    await row.getByRole('link', { name: `Edit page: ${show.name}` }).click()
    await expect(page).toHaveURL(new RegExp(`/admin/page-editor\\?show=${show.id}&from=shows`))
  })

  test('Show pages is for editors and admins only', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'events')
    await page.goto('/admin/show-pages')
    await expect(page).toHaveURL(/\/admin\/?$/)
  })
})
