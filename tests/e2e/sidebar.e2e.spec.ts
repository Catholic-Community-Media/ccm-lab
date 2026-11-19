import { expect, test } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

const SHOTS = '.superpowers/sdd/2026-11-16-ccm-lab-07c-staff-admin'
const nav = (page: import('@playwright/test').Page) => page.locator('.ccm-nav')
/** Groups start closed except the current screen's; open them all. */
async function openAll(page: import('@playwright/test').Page) {
  for (const head of await nav(page).locator('.ccm-nav__head[aria-expanded="false"]').all()) await head.click()
}

test.describe('sidebar (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')
  test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

  test('editor: plain-named tools by group; no raw lists, no Admin group', async ({ page }) => {
    await signIn(page, 'editor')
    await expect(nav(page).locator('.ccm-nav__head')).toHaveText(['Website', 'Radio', 'News & events', 'Forms & prayer'])
    await expect(nav(page).locator('.ccm-nav__head[aria-expanded="true"]')).toHaveCount(0) // on Home every group starts closed
    await openAll(page)
    for (const name of ['Home', 'Page editor', 'Menu & pages', 'Show pages', 'Announcement bar', 'Photos & files', 'Schedule', 'Special programming', 'EWTN import', 'Shows', 'Staff list', 'Staff sections', 'Staff page heading', 'Forms', 'Form responses']) {
      await expect(nav(page).getByRole('link', { name, exact: true }), name).toBeVisible()
    }
    for (const name of ['Users', 'Pages', 'Menu links', 'System pages', 'Site settings', 'Navigation', 'Site menu', 'Media']) await expect(page.locator('.nav__wrap').getByRole('link', { name, exact: true }), name).toHaveCount(0)
    await expect(nav(page).getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('aria-current', 'page')
    // Payload's theme is its own cookie, not the OS setting.
    await page.context().addCookies([{ name: 'payload-theme', value: 'dark', url: page.url() }])
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.locator('.nav-toggler').first().click()
    await expect(nav(page).locator('.ccm-nav__head[aria-expanded="true"]')).toHaveCount(4) // the opened groups are remembered
    // The nav scrolls (Plan 3 added a Forms section); what matters is that dark-mode links are visible once in view.
    const shows = nav(page).getByRole('link', { name: 'Shows', exact: true })
    await shows.scrollIntoViewIfNeeded()
    await expect(shows).toBeInViewport({ ratio: 1 })
    await page.screenshot({ path: `${SHOTS}/sidebar-dark.png` })
  })

  test('editor opening a raw list gets the notice; the Pages form still opens', async ({ page }) => {
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    for (const slug of ['pages', 'menuLinks', 'systemPages']) {
      await page.goto(`/admin/collections/${slug}`)
      await expect(page.getByRole('heading', { level: 1, name: 'Use Menu & pages and the Page editor' }), slug).toBeVisible()
      await expect(page.locator('.collection-list')).toHaveCount(0)
    }
    await expect(page.locator('.cs').getByRole('link', { name: /^Menu & pages/ })).toHaveAttribute('href', '/admin/site')
    await expect(page.locator('.cs').getByRole('link', { name: /^Page editor/ })).toHaveAttribute('href', '/admin/pages-picker')
    await page.goto(`/admin/collections/pages/${story.id}`)
    await expect(page.getByRole('link', { name: 'Edit page' })).toBeVisible()
  })

  test('admin: sees the Admin group and the real lists', async ({ page }) => {
    await signIn(page, 'admin')
    await openAll(page)
    for (const name of ['Users', 'Site settings', 'Radio markets', 'Lab status', 'Networks', 'Episodes', 'Pages', 'Menu links', 'System pages']) await expect(nav(page).getByRole('link', { name, exact: true }), name).toBeVisible()
    for (const name of ['Navigation', 'Site menu']) await expect(page.locator('.nav__wrap').getByRole('link', { name, exact: true })).toHaveCount(0)
    await page.goto('/admin/collections/pages')
    await expect(page.locator('.collection-list')).toBeVisible()
  })

  test('events: Home, Photos & files and the events tools', async ({ page }) => {
    await signIn(page, 'events')
    await openAll(page)
    await expect(nav(page).getByRole('link')).toHaveText(['Home', 'Photos & files', 'News stories', 'Wire', 'Events calendar', 'Event submissions settings'])
    for (const name of ['Forms', 'Form responses']) await expect(nav(page).getByRole('link', { name, exact: true }), name).toHaveCount(0)
  })
})
