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

  test('Change a page → search → Enter opens the editor; groups and chips are shown', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    await page.getByRole('region', { name: 'Your tools' }).getByRole('link', { name: /^Change a page/ }).click()
    await expect(page).toHaveURL(/\/admin\/pages-picker$/)
    for (const g of ['Show pages', 'Announcement bar']) await expect(page.getByRole('heading', { level: 2, name: g })).toBeVisible()
    await expect(page.getByRole('link', { name: /Our Story/ }).first()).toContainText(/Live|Hidden|Off|Not published yet/)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.screenshot({ path: `${SHOTS}/picker-dark.png`, fullPage: true })
    const search = page.getByRole('searchbox', { name: 'Find a page' })
    await expect(search).toBeFocused()
    await search.fill('our sto')
    await expect(page.getByRole('link', { name: /Our Story/ })).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 2, name: 'Show pages' })).toHaveCount(0)
    await search.press('Enter')
    await expect(page).toHaveURL(new RegExp(`/admin/page-editor\\?page=${story.id}&from=picker`))
  })

  test('picker on a phone: one column, no sideways scroll', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto('/admin/pages-picker')
    await expect(page.getByRole('searchbox', { name: 'Find a page' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  })
})
