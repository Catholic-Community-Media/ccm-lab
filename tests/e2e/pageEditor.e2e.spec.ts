import { expect, test } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

test.describe('page editor (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')
  test.describe.configure({ mode: 'serial' })

  test('opens from the board, shows the page modules, publishes, and refuses a stale save', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    await page.goto('/admin/site')
    await page.getByRole('button', { name: /^Our Story/ }).first().click()
    await page.getByRole('link', { name: 'Edit content' }).click()
    await expect(page).toHaveURL(new RegExp(`/admin/page-editor\\?page=${story.id}`))
    const preview = page.frameLocator('iframe').first()
    await expect(preview.getByText('We began in 1999.')).toBeVisible()

    // Two saves in a row from the same tab must both succeed (the returned version is what the next save is checked against).
    await page.getByRole('button', { name: 'Save draft' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible()
    await page.getByRole('button', { name: /^Publish/ }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Published' })).toBeVisible()

    // Someone else saves the page; this tab's next save is refused.
    const fresh = (await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { layout: unknown; updatedAt: string }
    const r = await page.request.post('/api/page-editor/save', { data: { target: { kind: 'page', id: story.id }, layout: fresh.layout, base: fresh.updatedAt, publish: true } })
    expect(r.ok()).toBe(true)
    await page.getByRole('button', { name: 'Publish changes' }).click()
    await expect(page.getByRole('alert').filter({ hasText: /newer version/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible()
  })

  test('autosaves a draft only, and History restores an earlier version', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await page.addInitScript(() => { (window as unknown as { __AUTOSAVE_MS: number }).__AUTOSAVE_MS = 1000 })
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(`/admin/page-editor?page=${story.id}`)
    const preview = page.frameLocator('iframe').first()
    await expect(preview.getByText('We began in 1999.')).toBeVisible()

    // A clean editor stays clean: no "Unsaved changes", no autosave, even after the autosave interval passes.
    await page.waitForTimeout(3000)
    await expect(page.getByRole('status').filter({ hasText: /Unsaved|Saving|saved|Published/ })).toHaveCount(0)

    const textOf = async (draft: boolean) => {
      const d = (await (await page.request.get(`/api/pages/${story.id}?depth=0${draft ? '&draft=true' : ''}`)).json()) as { layout: { content: { props: { text: string } }[] } }
      return d.layout.content[0].props.text
    }
    await preview.getByText('We began in 1999.').click()
    // [contenteditable] has a hidden 0x0 twin listed first; the visible textbox is the real editor.
    await page.getByRole('textbox').first().click()
    await page.keyboard.press('End')
    await page.keyboard.type(' Autosaved', { delay: 30 })
    await expect(page.getByRole('status').filter({ hasText: 'Unsaved changes' })).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible({ timeout: 40_000 })

    // Draft only: the draft has the word, the published page does not.
    expect(await textOf(true)).toContain('Autosaved')
    expect(await textOf(false)).not.toContain('Autosaved')
    expect(await (await page.request.get('/our-story')).text()).not.toContain('Autosaved')

    await page.getByRole('button', { name: 'History' }).click()
    const dialog = page.getByRole('dialog', { name: 'History' })
    await expect(dialog.getByText(/^Draft · /).first()).toBeVisible()
    await dialog.locator('li', { hasText: /^Published · / }).first().getByRole('button', { name: 'Restore' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Restored the version from' })).toBeVisible()
    // Autosave never writes a restored version by itself: wait past the interval, nothing is saved.
    await page.waitForTimeout(3500)
    await expect(page.getByRole('status').filter({ hasText: 'Restored the version from' })).toBeVisible()
    expect(await textOf(true)).toContain('Autosaved')
    await page.getByRole('button', { name: /^Publish/ }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Published' })).toBeVisible()
    expect(await textOf(true)).not.toContain('Autosaved')
    expect(await textOf(false)).not.toContain('Autosaved')
    expect(await (await page.request.get('/our-story')).text()).toContain('We began in 1999.')
  })

  test('editors cannot save an Embed module through the API', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const layout = { ...story.layout, content: [...story.layout.content, { type: 'Embed', props: { id: 'evil', html: '<script>x</script>', height: 200, title: 'x' } }] }
    const r = await page.request.post('/api/page-editor/save', { data: { target: { kind: 'page', id: story.id }, layout, base: story.updatedAt, publish: false } })
    expect(r.status()).toBe(400)
    expect(JSON.stringify(await r.json())).toMatch(/Only admins/)
  })

  test('the playlist preview endpoint is for signed-in editors only', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    expect((await page.request.get('/api/blocks/playlist?list=PLccmE2Efixture0000')).status()).toBe(403)
    await signIn(page, 'editor')
    const r = await page.request.get('/api/blocks/playlist?list=PLccmE2Efixture0000')
    expect(r.status()).toBe(200)
    expect((await r.json()).videos.length).toBeGreaterThan(0)
    expect((await (await page.request.get('/api/blocks/playlist?list=bad')).json()).videos).toEqual([])
  })
})
