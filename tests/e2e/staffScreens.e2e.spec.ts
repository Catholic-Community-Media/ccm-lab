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
    await expect(page.getByRole('option', { name: /Our Story/ }).first()).toContainText(/Live|Hidden|Off|Not published yet/)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.screenshot({ path: `${SHOTS}/picker-dark.png`, fullPage: true })
    const search = page.getByRole('combobox', { name: 'Find a page' })
    await expect(search).toBeFocused()
    // ARIA: the active row is the input's aria-activedescendant, and it follows ArrowDown
    await search.fill('')
    await expect(page.getByRole('listbox')).toBeVisible()
    const first = await search.getAttribute('aria-activedescendant')
    expect(first).toBeTruthy()
    await expect(page.locator(`[id="${first}"]`)).toHaveAttribute('role', 'option')
    await expect(page.locator(`[id="${first}"]`)).toHaveAttribute('aria-selected', 'true')
    await search.press('ArrowDown')
    await expect(search).not.toHaveAttribute('aria-activedescendant', first!)
    const second = await search.getAttribute('aria-activedescendant')
    await expect(page.locator(`[id="${second}"]`)).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator(`[id="${first}"]`)).toHaveAttribute('aria-selected', 'false')
    await expect(page.getByRole('group', { name: 'Show pages' })).toBeVisible()
    await search.fill('our sto')
    await expect(page.getByRole('option', { name: /Our Story/ })).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 2, name: 'Show pages' })).toHaveCount(0)
    await search.press('Enter')
    await expect(page).toHaveURL(new RegExp(`/admin/page-editor\\?page=${story.id}&from=picker`))
  })

  test('picker on a phone: one column, no sideways scroll', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto('/admin/pages-picker')
    await expect(page.getByRole('combobox', { name: 'Find a page' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  })

  test('editor header names what is edited, and ← Back returns where the user came from', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const show = (await (await page.request.get('/api/shows?where[slug][equals]=wake-up&depth=0')).json()).docs[0] as { id: number; name: string }

    // Picker → editor → Back → picker
    await page.goto('/admin/pages-picker')
    await page.getByRole('combobox', { name: 'Find a page' }).fill('our story')
    await page.getByRole('combobox', { name: 'Find a page' }).press('Enter')
    await expect(page.getByRole('heading', { level: 1, name: `Page · ${story.name}` })).toBeVisible()
    await expect(page.getByText('Changes go live when you Publish. Save draft keeps them private.')).toBeVisible()
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.screenshot({ path: `${SHOTS}/editor-dark.png` })
    await page.getByRole('link', { name: 'Back to Page editor' }).click()
    await expect(page).toHaveURL(/\/admin\/pages-picker$/)

    // Board drawer → Edit page → Back → board
    await page.goto('/admin/site')
    await expect(page.getByRole('heading', { level: 1, name: 'Menu & pages' })).toBeVisible()
    await page.getByRole('button', { name: /^Our Story/ }).first().click()
    await page.getByRole('link', { name: 'Edit page' }).click()
    await expect(page).toHaveURL(new RegExp(`/admin/page-editor\\?page=${story.id}&from=board`))
    await page.getByRole('link', { name: 'Back to Menu & pages' }).click()
    await expect(page).toHaveURL(/\/admin\/site$/)

    // Pages form → Edit page → Back → form
    await page.goto(`/admin/collections/pages/${story.id}`)
    await page.getByRole('link', { name: 'Edit page' }).click()
    await page.getByRole('link', { name: 'Back to the page settings' }).click()
    await expect(page).toHaveURL(new RegExp(`/admin/collections/pages/${story.id}$`))

    // Public pill → Edit page → Back → the public page
    await page.goto('/our-story')
    await page.getByRole('link', { name: 'Edit page' }).click()
    await expect(page).toHaveURL(new RegExp(`/admin/page-editor\\?page=${story.id}&from=public`))
    await page.getByRole('link', { name: 'Back to the page' }).click()
    await expect(page).toHaveURL(/\/our-story$/)

    // Show page and announcement bar headers; an unknown `from` goes Home.
    await page.goto(`/admin/page-editor?show=${show.id}&from=https://evil.example`)
    await expect(page.getByRole('heading', { level: 1, name: `Show page · ${show.name}` })).toBeVisible()
    await expect(page.getByText('Changes go live when you Publish.', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/admin')
    await page.goto('/admin/site')
    await page.getByRole('link', { name: 'Edit announcement bar' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Announcement bar' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Back to Menu & pages' })).toBeVisible()
  })

  test('picker: ArrowDown on empty results does not lose the highlight once results return', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    await page.goto('/admin/pages-picker')
    const search = page.getByRole('combobox', { name: 'Find a page' })
    await search.fill('zzzzzz')
    await search.press('ArrowDown')
    await search.fill('')
    await expect(page.locator('.cs [data-active="true"]')).toHaveCount(1)
    await expect(page.locator('.cs a.cs__row').first()).toHaveAttribute('data-active', 'true')
  })
})
