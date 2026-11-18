import { expect, test } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

const SHOTS = '.superpowers/sdd/2026-11-16-ccm-lab-07c-staff-admin'

test.describe('staff home (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')
  test.describe.configure({ mode: 'serial' })

  test('editor: greeting, tiles with hints, a draft under Needs attention, their own save under Recently edited', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    const base = async () => ((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { updatedAt: string }).updatedAt
    expect((await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: await base(), publish: false } })).ok()).toBe(true)
    try {
      await page.goto('/admin')
      await expect(page.getByRole('heading', { level: 1, name: 'Hello, E2E' })).toBeVisible()
      const tools = page.getByRole('region', { name: 'Your tools' })
      await expect(tools.getByRole('link', { name: /^Change a page/ })).toHaveAttribute('href', '/admin/pages-picker')
      await expect(tools.getByRole('link', { name: /^Schedule/ })).toContainText(/special program/)
      await expect(tools.getByRole('link', { name: /^Menu & pages/ })).toHaveAttribute('href', '/admin/site')
      await expect(tools.getByRole('link', { name: /^Show pages/ })).toHaveAttribute('href', '/admin/show-pages')
      await expect(tools.getByRole('link', { name: /^Announcement bar/ })).toContainText(/(On|Off)$/)
      const more = page.getByRole('region', { name: 'More tools' })
      await expect(more.getByRole('link', { name: /^Staff list/ })).toBeVisible()
      await expect(more.getByRole('link', { name: /^Photos & files/ })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Admin' })).toHaveCount(0)
      await expect(page.getByRole('region', { name: 'Needs attention' }).getByRole('link', { name: /Our Story — unpublished changes/ })).toHaveAttribute('href', `/admin/page-editor?page=${story.id}&from=home`)
      await expect(page.getByRole('region', { name: 'Recently edited' }).getByRole('listitem').filter({ hasText: story.name }).first()).toContainText(/you/i)
      // The old dashboard panel is gone.
      await expect(page.getByRole('region', { name: 'Schedule status' })).toHaveCount(0)
      await page.emulateMedia({ colorScheme: 'dark' })
      await page.reload()
      await expect(page.getByRole('heading', { level: 1, name: 'Hello, E2E' })).toBeVisible()
      await page.screenshot({ path: `${SHOTS}/home-dark.png`, fullPage: true })
    } finally {
      await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: await base(), publish: true } })
    }
  })

  test('publishing clears Needs attention and Recently edited shows the page once', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    const base = async () => ((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { updatedAt: string }).updatedAt
    const save = async (publish: boolean) =>
      expect((await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: await base(), publish } })).ok()).toBe(true)
    try {
      await save(false)
      await page.goto('/admin')
      await expect(page.getByRole('region', { name: 'Needs attention' }).getByText('Our Story — unpublished changes')).toBeVisible()
      await save(true)
      await page.reload()
      await expect(page.getByRole('heading', { level: 1, name: 'Hello, E2E' })).toBeVisible()
      await expect(page.getByText('Our Story — unpublished changes')).toHaveCount(0)
      const items = page.getByRole('region', { name: 'Recently edited' }).getByRole('listitem').filter({ hasText: 'Our Story' })
      await expect(items).toHaveCount(1)
      await expect(items.first()).toContainText(/you published/i)
    } finally {
      await save(true)
    }
  })

  test('admin: the Admin tile group comes last', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'admin')
    const admin = page.getByRole('region', { name: 'Admin' })
    await expect(admin.getByRole('link', { name: /^Users/ })).toBeVisible()
    await expect(admin.getByRole('link', { name: /^Pages/ })).toHaveAttribute('href', '/admin/collections/pages')
  })

  test('events: Photos & files only, no Needs attention', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'events')
    await expect(page.getByRole('heading', { level: 1, name: 'Hello, E2E' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Your tools' })).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'More tools' }).getByRole('link')).toHaveText([/^Photos & files/])
    await expect(page.getByRole('region', { name: 'Needs attention' })).toHaveCount(0)
  })
})
