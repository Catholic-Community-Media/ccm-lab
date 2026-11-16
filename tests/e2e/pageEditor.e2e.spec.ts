import { expect, test } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

test.describe('page editor (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')
  test.describe.configure({ mode: 'serial' })

  test('the Pages edit form has an Edit page button that opens the editor', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    await page.goto(`/admin/collections/pages/${story.id}`)
    await page.getByRole('link', { name: 'Edit page' }).click()
    await expect(page).toHaveURL(new RegExp(`/admin/page-editor\\?page=${story.id}`))
    await expect(page.frameLocator('iframe').first().getByText('We began in 1999.')).toBeVisible()
    await page.goto('/admin/collections/pages/create')
    await expect(page.getByText('Save the page first, then edit its content')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Edit page' })).toHaveCount(0)
  })

  test('the preview uses the public site fonts', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    await page.goto(`/admin/page-editor?page=${story.id}`)
    const para = page.frameLocator('iframe').first().getByText('We began in 1999.')
    await expect(para).toBeVisible()
    await expect.poll(() => para.evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Nunito Sans')
    const heading = page.frameLocator('iframe').first().locator('h1, h2, h3').first()
    await expect.poll(() => heading.evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Barlow')
  })

  test('signed-in staff see Edit page on a public page and it opens that page in the editor', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    await page.goto('/our-story')
    await page.getByRole('link', { name: 'Edit page' }).click()
    await expect(page).toHaveURL(new RegExp(`/admin/page-editor\\?page=${story.id}`))
    await expect(page.frameLocator('iframe').first().getByText('We began in 1999.')).toBeVisible()
  })

  test('opens from the board, shows the page modules, publishes, and refuses a stale save', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    await page.goto('/admin/site')
    await page.getByRole('button', { name: /^Our Story/ }).first().click()
    await page.getByRole('link', { name: 'Edit page' }).click()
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

    // A second autosave replaces the first autosave version instead of adding one: history doesn't grow, and the
    // version just before the autosave is still the published one.
    const recent = async () => (await (await page.request.get(`/api/pages/versions?where[parent][equals]=${story.id}&sort=-updatedAt&limit=2&depth=0`)).json()) as { totalDocs: number; docs: { version: { _status: string } }[] }
    const afterFirst = (await recent()).totalDocs
    await page.keyboard.type(' again', { delay: 30 })
    await expect(page.getByRole('status').filter({ hasText: 'Unsaved changes' })).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible({ timeout: 40_000 })
    expect(await textOf(true)).toContain('Autosaved again')
    const after = await recent()
    expect(after.totalDocs).toBeLessThanOrEqual(afterFirst) // at the 25-version cap Payload prunes the oldest before the replaced one is removed
    expect(after.docs.map((d) => d.version._status)).toEqual(['draft', 'published'])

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

  test('the Text toolbar makes a bullet list that publishes to a <ul><li>, and the preview takes inline typing and headings', async ({ page, context, baseURL }) => {
    test.setTimeout(90_000)
    await addLabCookie(context, baseURL)
    await page.emulateMedia({ colorScheme: 'dark' }) // Payload's dark admin theme
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    await page.setViewportSize({ width: 1600, height: 900 })
    const draftText = async () => ((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { layout: { content: { props: { text: string } }[] } }).layout.content[0].props.text
    // The toolbar is plain buttons (no popovers). Pressing one must not pull focus/selection out of the editor (Safari does that unless mousedown is cancelled).
    const tool = (title: string) => page.locator(`[class*="RichTextMenu"] button[title="${title}"]:visible`).first()
    const publicHtml = async () => (await (await page.request.get('/our-story')).text())
    try {
      await page.goto(`/admin/page-editor?page=${story.id}`)
      const preview = page.frameLocator('iframe').first()
      await expect(preview.getByText('We began in 1999.')).toBeVisible()
      await preview.getByText('We began in 1999.').click()

      // Every control the staff were promised is on the toolbar.
      for (const t of ['Bold', 'Italic', 'Underline', 'Strikethrough', 'Link', 'Text colour', 'Highlight', 'Clear formatting', 'Bullet list', 'Ordered list', 'Outdent', 'Indent', 'Blockquote', 'Horizontal rule', 'Align left', 'Align center', 'Align right', 'Undo', 'Redo']) await expect(tool(t), t).toBeVisible()
      await expect(page.locator('select[aria-label="Text style"]:visible').first()).toBeVisible()
      await expect(page.locator('[class*="RichTextMenu"] button[title="Inline code"]:visible')).toHaveCount(0)
      await expect(page.locator('[class*="RichTextMenu"] button[title="Code block"]:visible')).toHaveCount(0)
      // Safari root cause guard: mousedown on a toolbar button is cancelled, so the editor keeps its selection.
      expect(await tool('Bullet list').evaluate((b) => { const ev = new MouseEvent('mousedown', { bubbles: true, cancelable: true }); b.dispatchEvent(ev); return ev.defaultPrevented })).toBe(true)

      // Toolbar: the whole line becomes a bullet list.
      await page.getByRole('textbox').first().click()
      await page.keyboard.press('ControlOrMeta+A')
      await tool('Bullet list').click()
      if (process.env.RICHTEXT_SHOT) await page.screenshot({ path: process.env.RICHTEXT_SHOT }) // optional screenshot of the toolbar
      await expect(preview.locator('.blk-text ul li')).toContainText('We began in 1999.')
      await expect(page.getByRole('status').filter({ hasText: 'Unsaved changes' })).toBeVisible()
      await page.getByRole('button', { name: /^Publish/ }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Published' })).toBeVisible()
      expect(await draftText()).toMatch(/<ul>\s*<li>/)
      await expect.poll(async () => (await publicHtml()).match(/<ul>\s*<li>(<p>)?We began in 1999\./)?.[0], { timeout: 15_000 }).toBeTruthy()

      // Bullets off, numbered list on, published.
      await page.getByRole('textbox').first().click()
      await page.keyboard.press('ControlOrMeta+A')
      await tool('Bullet list').click()
      await expect(preview.locator('.blk-text ul')).toHaveCount(0)
      await tool('Ordered list').click()
      await expect(preview.locator('.blk-text ol li')).toContainText('We began in 1999.')
      await page.getByRole('button', { name: /^Publish/ }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Published' })).toBeVisible()
      await expect.poll(async () => (await publicHtml()).match(/<ol>\s*<li>(<p>)?We began in 1999\./)?.[0], { timeout: 15_000 }).toBeTruthy()
      await tool('Ordered list').click() // off again

      // Centre alignment survives the sanitizer and reaches the public page.
      await tool('Align center').click()
      await expect(preview.locator('.blk-text p')).toHaveCSS('text-align', 'center')
      await page.getByRole('button', { name: /^Publish/ }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Published' })).toBeVisible()
      expect(await draftText()).toMatch(/<p style="text-align:\s*center;?">We began in 1999\.<\/p>/)
      await expect.poll(async () => (await publicHtml()).match(/<p style="text-align:\s*center;?">We began in 1999\./)?.[0], { timeout: 15_000 }).toBeTruthy()

      // Back to left, then a heading via the toolbar.
      await tool('Align left').click()
      await page.locator('select[aria-label="Text style"]:visible').first().selectOption('h2')
      await expect(preview.locator('.blk-text h2')).toHaveText('We began in 1999.')

      // Inline: click into the text in the preview and type there (focus must survive the first keystroke).
      const inline = preview.locator('.blk-text [contenteditable="true"]')
      await inline.click()
      await expect(inline).toBeFocused()
      for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight') // End does not move the caret inside the scaled preview iframe
      await page.keyboard.type(' inline', { delay: 30 })
      await expect(preview.locator('.blk-text h2')).toHaveText('We began in 1999. inline')
      await expect(page.getByRole('textbox').first()).toContainText('We began in 1999. inline')
      await page.getByRole('button', { name: 'Save draft' }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible()
      expect(await draftText()).toMatch(/^<h2( style="text-align:\s*left;?")?>We began in 1999\. inline<\/h2>$/)
    } finally {
      const now = (await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { updatedAt: string }
      await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: now.updatedAt, publish: true } })
    }
    expect(await draftText()).toBe('<p>We began in 1999.</p>')
    expect(await (await page.request.get('/our-story')).text()).not.toMatch(/<h2>We began in 1999/)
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

  test('a settings save or other REST write never puts back an older layout', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    const get = async (draft: boolean) => (await (await page.request.get(`/api/pages/${story.id}?depth=0${draft ? '&draft=true' : ''}`)).json()) as { layout: unknown; updatedAt: string }
    const old = story.layout as { content: { props: { id: string; text?: string } }[] }
    const newer = { ...old, content: old.content.map((b) => (b.props.id === 't1' ? { ...b, props: { ...b.props, text: '<p>We began in 1999. Newer layout.</p>' } } : b)) }
    try {
      expect((await page.request.post('/api/page-editor/save', { data: { target, layout: newer, base: story.updatedAt, publish: true } })).ok()).toBe(true)
      // A settings form opened before that publish submits its old copy of the (hidden) layout: published, then as a draft.
      expect((await page.request.patch(`/api/pages/${story.id}?depth=0&draft=false`, { data: { name: story.name, layout: old, _status: 'published' } })).ok()).toBe(true)
      expect(JSON.stringify((await get(false)).layout)).toContain('Newer layout.')
      expect((await page.request.patch(`/api/pages/${story.id}?depth=0&draft=true`, { data: { name: story.name, layout: old, _status: 'draft' } })).ok()).toBe(true)
      expect(JSON.stringify((await get(true)).layout)).toContain('Newer layout.')
      expect(JSON.stringify((await get(false)).layout)).toContain('Newer layout.')
    } finally {
      await page.request.post('/api/page-editor/save', { data: { target, layout: old, base: (await get(true)).updatedAt, publish: true } })
    }
    expect(JSON.stringify((await get(false)).layout)).not.toContain('Newer layout.')
  })

  test('the board drawer says when a published page has an unpublished draft', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    const note = page.getByRole('dialog').getByRole('note')
    try {
      const r = await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: story.updatedAt, publish: false } })
      expect(r.ok()).toBe(true)
      await page.goto('/admin/site')
      await page.getByRole('button', { name: /^Our Story/ }).first().click()
      await expect(note).toHaveText('This page has unpublished content changes. Menu and settings changes go live when you publish it in the page editor.')
    } finally {
      const now = (await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { updatedAt: string }
      await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: now.updatedAt, publish: true } })
    }
    await page.reload()
    await page.getByRole('button', { name: /^Our Story/ }).first().click()
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Save' })).toBeEnabled()
    await expect(note).toHaveCount(0)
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

  test('adds an Image module, shows the friendly warning, uploads in place, publishes, and cleans up', async ({ page, context, baseURL }) => {
    test.setTimeout(90_000)
    await addLabCookie(context, baseURL)
    await page.emulateMedia({ colorScheme: 'dark' }) // Payload's dark admin theme: the media dialog must stay readable
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const original = JSON.stringify(story.layout.content.map((c: { type: string }) => c.type))
    await page.setViewportSize({ width: 1600, height: 900 })
    // Remember exactly which Media item this test uploads, so cleanup never touches anything else.
    let uploadedId: number | string | undefined
    page.on('response', async (r) => {
      if (r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/media' && r.ok()) {
        const body = (await r.json().catch(() => null)) as { doc?: { id?: number | string } } | null
        uploadedId = body?.doc?.id
      }
    })
    try {
      await page.goto(`/admin/page-editor?page=${story.id}`)
      const preview = page.frameLocator('iframe').first()
      await expect(preview.getByText('We began in 1999.')).toBeVisible()

      // Drag the "Image" tray item into the preview (dnd-kit needs real pointer moves).
      const item = page.locator('[class*="Drawer"]').getByText('Image', { exact: true }).first()
      const from = (await item.boundingBox())!
      const to = (await preview.getByText('We began in 1999.').boundingBox())!
      await page.mouse.move(from.x + 20, from.y + 10)
      await page.mouse.down()
      await page.mouse.move(from.x + 60, from.y + 30, { steps: 5 })
      await page.mouse.move(to.x + 20, to.y + to.height + 30, { steps: 15 })
      await page.waitForTimeout(300)
      await page.mouse.move(to.x + 22, to.y + to.height + 32, { steps: 3 })
      await page.mouse.up()
      await expect(preview.getByRole('note').filter({ hasText: 'Choose or upload an image.' })).toBeVisible()

      // Upload in place: alt text is required before the upload button works.
      await page.getByRole('button', { name: 'Upload new' }).click()
      const dialog = page.getByRole('dialog', { name: 'Upload an image' })
      await dialog.locator('input[type=file]').setInputFiles('public/icons/ccr-logo-512x512.png')
      await expect(dialog.getByRole('button', { name: 'Upload', exact: true })).toBeDisabled()
      await dialog.getByLabel(/Alt text/).fill('CCM logo')
      await expect(dialog.getByText('Describe the image for people who can’t see it.')).toBeVisible()
      await page.screenshot({ path: '.superpowers/sdd/2026-11-14-ccm-lab-07b-puck-editor/task-7b-dark.png' })
      await dialog.getByRole('button', { name: 'Upload', exact: true }).click()
      await expect(dialog).toBeHidden()
      await expect(preview.getByRole('note').filter({ hasText: 'Choose or upload an image.' })).toHaveCount(0)
      await expect(preview.locator('img[alt="CCM logo"]')).toBeVisible()
      await page.getByRole('button', { name: /^Publish/ }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Published' })).toBeVisible()
      await expect(async () => {
        expect(await (await page.request.get('/our-story')).text()).toContain('alt="CCM logo"')
      }).toPass({ timeout: 15_000 })

      // Remove the module and publish back.
      await preview.locator('img[alt="CCM logo"]').click()
      await preview.getByTitle('Delete').click()
      await expect(preview.locator('img[alt="CCM logo"]')).toHaveCount(0)
      await page.getByRole('button', { name: /^Publish/ }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Published' })).toBeVisible()
    } finally {
      // Whatever happened above, leave Our Story as it was and remove the uploaded file.
      const now = (await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { layout: { content: { type: string }[] }; updatedAt: string }
      if (JSON.stringify(now.layout.content.map((c) => c.type)) !== original) {
        const layout = { ...now.layout, content: now.layout.content.filter((c) => c.type !== 'Image') }
        await page.request.post('/api/page-editor/save', { data: { target: { kind: 'page', id: story.id }, layout, base: now.updatedAt, publish: true } })
      }
      if (uploadedId != null) await page.request.delete(`/api/media/${uploadedId}`)
    }
    if (uploadedId != null) expect((await page.request.get(`/api/media/${uploadedId}?depth=0`)).status()).toBe(404)
    expect(await (await page.request.get('/our-story')).text()).not.toContain('alt="CCM logo"')
  })
  test('Text + image and Columns: publish, image beside text and columns side by side on desktop, stacked on a phone; no Embed in a column', async ({ page, context, baseURL }) => {
    test.setTimeout(120_000)
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    const latest = async () => ((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { updatedAt: string }).updatedAt
    const dir = '.superpowers/sdd/2026-11-14-ccm-lab-07b-puck-editor'
    let mediaId: number | undefined
    try {
      // Upload a test image (deleted again at the end).
      const { readFileSync } = await import('node:fs')
      const up = await page.request.post('/api/media', { multipart: {
        file: { name: 'tic-test-logo.png', mimeType: 'image/png', buffer: readFileSync('public/icons/ccr-logo-512x512.png') },
        _payload: JSON.stringify({ alt: 'TIC test logo' }),
      } })
      expect(up.ok(), await up.text()).toBe(true)
      const m = (await up.json()).doc as { id: number; url: string; alt: string; width: number; height: number; filename: string; mimeType: string }
      mediaId = m.id
      const pick = { id: m.id, url: m.url, alt: m.alt, width: m.width, height: m.height, filename: m.filename, mimeType: m.mimeType }
      const words = 'Catholic Community Media brings the Good News to Baton Rouge and New Orleans every day. '.repeat(6)
      const layout = { ...story.layout, content: [
        ...story.layout.content,
        { type: 'TextImage', props: { id: 'tic-ti', text: `<p>TIC wrap text. ${words}</p>`, image: pick, caption: 'TIC caption', side: 'right', imageSize: 'small', width: 'normal' } },
        { type: 'Columns', props: { id: 'tic-cols', layout: 'equal', width: 'wide', col3: [],
          col1: [{ type: 'Text', props: { id: 'tic-c1', text: '<p>TIC left column.</p>', width: 'full' } }],
          col2: [{ type: 'Text', props: { id: 'tic-c2', text: '<p>TIC right column.</p>', width: 'normal' } }] } },
      ] }
      const r = await page.request.post('/api/page-editor/save', { data: { target, layout, base: story.updatedAt, publish: true } })
      expect(r.status(), await r.text()).toBe(200)

      // An editor can't put an Embed in a column (the column allowlist refuses it before the Embed guard).
      const evil = { ...layout, content: layout.content.map((b: { type: string; props: Record<string, unknown> }) => (b.props.id === 'tic-cols'
        ? { ...b, props: { ...b.props, col2: [{ type: 'Embed', props: { id: 'tic-evil', html: '<script>x</script>', height: 200, title: 'x' } }] } } : b)) }
      const bad = await page.request.post('/api/page-editor/save', { data: { target, layout: evil, base: await latest(), publish: false } })
      expect(bad.status()).toBe(400)
      expect(JSON.stringify(await bad.json())).toMatch(/column can’t hold a “Embed” module/)

      // Public page, desktop: the image floats right of the wrapping text; the two columns sit side by side.
      await page.setViewportSize({ width: 1280, height: 900 })
      await expect(async () => {
        await page.goto('/our-story')
        await expect(page.getByText('TIC left column.')).toBeVisible({ timeout: 1000 })
      }).toPass({ timeout: 20_000 })
      const box = async (l: import('@playwright/test').Locator) => (await l.boundingBox())!
      const img = page.locator('img[alt="TIC test logo"]')
      const wrap = page.getByText(/^TIC wrap text\./)
      await expect(img).toBeVisible()
      await expect(page.getByText('TIC caption')).toBeVisible()
      let [i, t] = [await box(img), await box(wrap)]
      expect(i.x).toBeGreaterThan(t.x + t.width / 2) // floated to the right half
      expect(i.y).toBeLessThan(t.y + t.height) // beside the text, not below it
      const section = await box(page.locator('.blk-textimage'))
      expect(i.width).toBeGreaterThan(section.width * 0.3)
      expect(i.width).toBeLessThan(section.width * 0.36)
      let [a, b] = [await box(page.getByText('TIC left column.')), await box(page.getByText('TIC right column.'))]
      expect(Math.abs(a.y - b.y)).toBeLessThan(2)
      expect(b.x).toBeGreaterThan(a.x + a.width)
      await page.locator('.blk-textimage').scrollIntoViewIfNeeded()
      await page.screenshot({ path: `${dir}/tic-public-desktop.png`, fullPage: true })

      // Phone: image above the text at full width; columns stacked in order; nothing sticks out to the right.
      await page.setViewportSize({ width: 390, height: 844 })
      ;[i, t] = [await box(img), await box(wrap)]
      expect(i.y + i.height).toBeLessThanOrEqual(t.y)
      expect(i.width).toBeGreaterThan((await box(page.locator('.blk-textimage'))).width - 2)
      ;[a, b] = [await box(page.getByText('TIC left column.')), await box(page.getByText('TIC right column.'))]
      expect(b.y).toBeGreaterThanOrEqual(a.y + a.height)
      expect(Math.abs(a.x - b.x)).toBeLessThan(2)
      // (Our Story's People list overflows on phones on its own — a separate issue — so only these modules are checked.)
      expect(await page.evaluate(() => Array.from(document.querySelectorAll('.blk-textimage, .blk-textimage *, .blk-columns, .blk-columns *')).every((el) => el.getBoundingClientRect().right <= window.innerWidth))).toBe(true)
      await page.screenshot({ path: `${dir}/tic-public-phone.png`, fullPage: true })

      // The editor shows both modules.
      await page.setViewportSize({ width: 1600, height: 1000 })
      await page.goto(`/admin/page-editor?page=${story.id}`)
      const preview = page.frameLocator('iframe').first()
      await expect(preview.getByText('TIC right column.')).toBeVisible()
      await expect(preview.locator('img[alt="TIC test logo"]')).toBeVisible()
      // A module inside a column has no Size option; the same module at the top level has one.
      await preview.getByText('TIC left column.').click()
      await expect(page.getByText('Text', { exact: true }).last()).toBeVisible() // the nested Text's own fields are showing
      await expect(page.getByRole('radiogroup', { name: 'Image size' })).toHaveCount(0)
      await page.screenshot({ path: `${dir}/tic-editor-nested.png` })
      await expect(page.getByRole('radiogroup', { name: 'Size', exact: true })).toHaveCount(0)
      await preview.getByText(/^TIC wrap text\./).click()
      await expect(page.getByRole('radiogroup', { name: 'Size', exact: true })).toHaveCount(1)
      // Scrolling the canvas (Puck re-walks the data, putting Columns' slot props first) is not an edit.
      const canvas = (await page.locator('iframe').first().boundingBox())!
      await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + 200)
      for (let n = 0; n < 5; n++) await page.mouse.wheel(0, 200)
      await page.waitForTimeout(1000)
      await expect(page.getByRole('status').filter({ hasText: 'Unsaved changes' })).toHaveCount(0)
      // A taller window so both modules are in the screenshot.
      await page.setViewportSize({ width: 1600, height: 1500 })
      await page.waitForTimeout(800)
      await page.screenshot({ path: `${dir}/tic-editor.png` })
    } finally {
      await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: await latest(), publish: true } })
      if (mediaId != null) await page.request.delete(`/api/media/${mediaId}`)
    }
    expect(JSON.stringify(((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { layout: unknown }).layout)).not.toContain('tic-')
  })

  test('Headline and Cards: publish, banner text and button over the image, cards in a row on desktop, 2 on a tablet, stacked on a phone; the picture tray lists them', async ({ page, context, baseURL }) => {
    test.setTimeout(120_000)
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    const latest = async () => ((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { updatedAt: string }).updatedAt
    const dir = '.superpowers/sdd/2026-11-14-ccm-lab-07b-puck-editor'
    let mediaId: number | undefined
    try {
      const { readFileSync } = await import('node:fs')
      const up = await page.request.post('/api/media', { multipart: {
        file: { name: 'thc-test-logo.png', mimeType: 'image/png', buffer: readFileSync('public/icons/ccr-logo-512x512.png') },
        _payload: JSON.stringify({ alt: 'THC test logo' }),
      } })
      expect(up.ok(), await up.text()).toBe(true)
      const m = (await up.json()).doc as { id: number; url: string; alt: string; width: number; height: number; filename: string; mimeType: string }
      mediaId = m.id
      const pick = { id: m.id, url: m.url, alt: m.alt, width: m.width, height: m.height, filename: m.filename, mimeType: m.mimeType }
      const layout = { ...story.layout, content: [
        { type: 'Headline', props: { id: 'thc-head', image: pick, title: 'THC Welcome to Catholic Community Media', subtitle: 'Good news every day, on the radio and online.', buttonLabel: 'Listen live', buttonHref: '/listen', height: 'tall', align: 'center' } },
        ...story.layout.content,
        { type: 'Cards', props: { id: 'thc-cards', style: 'images', items: [
          { image: pick, title: 'THC Card One', text: 'First card text.', href: '/about', linkLabel: 'Learn more' },
          { image: pick, title: 'THC Card Two', text: 'Second card text.', href: 'https://example.com/two', linkLabel: 'Read it' },
          { image: pick, title: 'THC Card Three', text: 'Third card, not clickable.', href: '', linkLabel: 'Learn more' },
        ] } },
      ] }
      const r = await page.request.post('/api/page-editor/save', { data: { target, layout, base: story.updatedAt, publish: true } })
      expect(r.status(), await r.text()).toBe(200)

      // Hardening: an object where text belongs is refused, not stored.
      const evil = { ...layout, content: layout.content.map((b: { type: string; props: Record<string, unknown> }) => (b.props.id === 'thc-head' ? { ...b, props: { ...b.props, title: { x: 1 } } } : b)) }
      const bad = await page.request.post('/api/page-editor/save', { data: { target, layout: evil, base: await latest(), publish: false } })
      expect(bad.status()).toBe(400)

      await page.setViewportSize({ width: 1280, height: 900 })
      await expect(async () => {
        await page.goto('/our-story')
        await expect(page.getByRole('heading', { level: 2, name: 'THC Welcome to Catholic Community Media' })).toBeVisible({ timeout: 1000 })
      }).toPass({ timeout: 20_000 })
      const box = async (l: import('@playwright/test').Locator) => (await l.boundingBox())!
      const banner = page.locator('.blk-headline')
      const btn = banner.getByRole('link', { name: 'Listen live' })
      await expect(btn).toHaveAttribute('href', '/listen')
      const [bb, tb, hb] = [await box(btn), await box(banner), await box(page.getByRole('heading', { level: 2, name: /^THC Welcome/ }))]
      expect(bb.y).toBeGreaterThan(hb.y + hb.height - 2) // the button sits under the title, inside the banner
      expect(bb.y + bb.height).toBeLessThanOrEqual(tb.y + tb.height)
      expect(bb.height).toBeGreaterThanOrEqual(44)
      expect(tb.height).toBeGreaterThan(380) // Tall
      await expect(banner.locator('img')).toBeVisible()
      // Three cards in one row, equal width; two of them are whole-card links (one <a> each), the third is plain.
      const cards = page.locator('.blk-cards li')
      await expect(cards).toHaveCount(3)
      const cb = [await box(cards.nth(0)), await box(cards.nth(1)), await box(cards.nth(2))]
      expect(Math.abs(cb[0].y - cb[2].y)).toBeLessThan(2)
      expect(Math.abs(cb[0].width - cb[1].width)).toBeLessThan(2)
      expect(cb[1].x).toBeGreaterThan(cb[0].x + cb[0].width - 1)
      await expect(page.locator('.blk-cards li a')).toHaveCount(2)
      await expect(page.locator('.blk-cards li a').first()).toHaveAttribute('href', '/about')
      await expect(page.getByRole('heading', { level: 3, name: 'THC Card One' })).toBeVisible()
      expect((await box(page.locator('.blk-cards li a').first())).height).toBeGreaterThanOrEqual(44)
      await page.locator('.blk-cards').scrollIntoViewIfNeeded()
      await page.screenshot({ path: `${dir}/thc-public-desktop.png`, fullPage: true })

      // Tablet: two per row. Phone: stacked, nothing sticks out to the right.
      await page.setViewportSize({ width: 768, height: 900 })
      const [t0, t1, t2] = [await box(cards.nth(0)), await box(cards.nth(1)), await box(cards.nth(2))]
      expect(Math.abs(t0.y - t1.y)).toBeLessThan(2)
      expect(t2.y).toBeGreaterThan(t0.y + t0.height - 1)
      await page.setViewportSize({ width: 390, height: 844 })
      const p0 = await box(cards.nth(0))
      const p1 = await box(cards.nth(1))
      expect(p1.y).toBeGreaterThanOrEqual(p0.y + p0.height - 1)
      expect(Math.abs(p0.x - p1.x)).toBeLessThan(2)
      expect(await page.evaluate(() => Array.from(document.querySelectorAll('.blk-headline, .blk-headline *, .blk-cards, .blk-cards *')).every((el) => el.getBoundingClientRect().right <= window.innerWidth + 0.5))).toBe(true)
      expect(await page.evaluate(() => document.querySelector('.blk-headline')!.getBoundingClientRect().height)).toBeGreaterThanOrEqual(400)
      await page.screenshot({ path: `${dir}/thc-public-phone.png`, fullPage: true })

      // The editor: the picture tray opens with Sections first, and both modules show in the preview.
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(`/admin/page-editor?page=${story.id}`)
      const preview = page.frameLocator('iframe').first()
      await expect(preview.getByRole('heading', { level: 2, name: /^THC Welcome/ })).toBeVisible()
      await expect(preview.getByRole('heading', { level: 3, name: 'THC Card Two' })).toBeVisible()
      // (Puck draws each tray item twice, a ghost and the live one; only the live one carries the test id.)
      const tiles = page.locator('[data-testid^="drawer-item:"]')
      expect((await tiles.allInnerTexts()).slice(0, 4).map((n) => n.trim())).toEqual(['Headline', 'Cards', 'Text + image', 'Columns'])
      await expect(tiles.first().locator('svg[aria-hidden="true"]')).toBeVisible()
      await page.screenshot({ path: `${dir}/thc-tray.png` })
      // Headline has no Size field; Cards has none either.
      await preview.getByRole('heading', { level: 2, name: /^THC Welcome/ }).click()
      await expect(page.getByRole('radiogroup', { name: 'Size', exact: true })).toHaveCount(0)
      await expect(page.getByText('Height', { exact: true }).locator('visible=true').first()).toBeVisible()
    } finally {
      await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: await latest(), publish: true } })
      if (mediaId != null) await page.request.delete(`/api/media/${mediaId}`)
    }
    expect(JSON.stringify(((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { layout: unknown }).layout)).not.toContain('thc-')
  })

  test('Columns built in the editor: drag in Columns and a Text, save; hidden column 3 note; an empty Text loads clean', async ({ page, context, baseURL }) => {
    test.setTimeout(120_000)
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    const latest = async () => ((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { updatedAt: string; layout: { content: { type: string; props: Record<string, unknown> }[] } })
    const dir = '.superpowers/sdd/2026-11-14-ccm-lab-07b-puck-editor'
    // dnd-kit needs real pointer moves.
    const drag = async (from: { x: number; y: number; width: number; height: number }, to: { x: number; y: number }) => {
      await page.mouse.move(from.x + 20, from.y + 10)
      await page.mouse.down()
      await page.mouse.move(from.x + 60, from.y + 30, { steps: 5 })
      await page.mouse.move(to.x, to.y, { steps: 15 })
      await page.waitForTimeout(300)
      await page.mouse.move(to.x + 2, to.y + 2, { steps: 3 })
      await page.mouse.up()
    }
    try {
      await page.setViewportSize({ width: 1600, height: 1400 })
      await page.goto(`/admin/page-editor?page=${story.id}`)
      const preview = page.frameLocator('iframe').first()
      await expect(preview.getByText('We began in 1999.')).toBeVisible()
      const tray = (name: string) => page.locator('[class*="Drawer"]').getByText(name, { exact: true }).first()
      const anchorText = (await preview.getByText('We began in 1999.').boundingBox())!
      await drag((await tray('Columns').boundingBox())!, { x: anchorText.x + 20, y: anchorText.y + anchorText.height + 30 })
      const col = preview.locator('.blk-columns__col').first()
      await expect(col).toBeVisible()
      const c = (await col.boundingBox())!
      await drag((await tray('Text').boundingBox())!, { x: c.x + c.width / 2, y: c.y + c.height / 2 })
      await expect(preview.locator('.blk-columns__col').first().getByText('Write something…')).toBeVisible()
      await page.getByRole('button', { name: 'Save draft' }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible()
      const saved = (await latest()).layout.content.find((b) => b.type === 'Columns')!
      expect(saved.props).toMatchObject({ layout: 'equal', width: 'wide', col2: [], col3: [] })
      expect((saved.props.col1 as { type: string }[]).map((b) => b.type)).toEqual(['Text'])
      await page.screenshot({ path: `${dir}/tic-editor-dragged.png` })

      // Modules kept in column 3 under a two-column layout: the editor says so (the public page doesn't show them).
      const now = await latest()
      const hidden = { ...now.layout, content: now.layout.content.map((b) => (b.type === 'Columns' ? { ...b, props: { ...b.props, col3: [{ type: 'Text', props: { id: 'tic-hidden', text: '<p>TIC hidden col3.</p>', width: 'normal' } }] } } : b)) }
      expect((await page.request.post('/api/page-editor/save', { data: { target, layout: hidden, base: now.updatedAt, publish: false } })).status()).toBe(200)
      await page.goto(`/admin/page-editor?page=${story.id}`)
      await expect(preview.getByRole('note').filter({ hasText: 'Column 3 is hidden in this layout. Its modules are kept, but they won’t show.' })).toBeVisible()
      await expect(preview.getByText('TIC hidden col3.')).toHaveCount(0)
      await page.waitForTimeout(2500)
      await expect(page.getByRole('status').filter({ hasText: 'Unsaved changes' })).toHaveCount(0)

      // A page with an empty Text (stored as '') opens without "Unsaved changes" and doesn't autosave.
      const n2 = await latest()
      const empty = { ...story.layout, content: [...story.layout.content, { type: 'Text', props: { id: 'tic-empty', text: '<p></p>', width: 'normal' } }] }
      expect((await page.request.post('/api/page-editor/save', { data: { target, layout: empty, base: n2.updatedAt, publish: false } })).status()).toBe(200)
      const stored = await latest()
      expect(stored.layout.content.find((b) => b.props.id === 'tic-empty')!.props.text).toBe('')
      await page.addInitScript(() => { (window as unknown as { __AUTOSAVE_MS: number }).__AUTOSAVE_MS = 1000 })
      await page.goto(`/admin/page-editor?page=${story.id}`)
      await expect(preview.getByText('We began in 1999.')).toBeVisible()
      await page.waitForTimeout(3500)
      await expect(page.getByRole('status').filter({ hasText: /Unsaved|Saving|saved/ })).toHaveCount(0)
      expect((await latest()).updatedAt).toBe(stored.updatedAt)
    } finally {
      await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: (await latest()).updatedAt, publish: true } })
    }
    expect(JSON.stringify((await latest()).layout)).not.toContain('Columns')
  })

  test('footer top: an editor builds it, it shows above the footer, an editor cannot clear an Embed', async ({ page, browser, context, baseURL }) => {
    test.setTimeout(120_000)
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const current = async (p: typeof page) => ((await (await p.request.get('/api/globals/footerTop?depth=0')).json()) as { updatedAt?: string }).updatedAt ?? 'new'
    const text = (t: string) => ({ root: { props: {} }, content: [{ type: 'Text', props: { id: 'ft', text: `<p>${t}</p>`, width: 'normal' } }] })
    const save = (p: typeof page, layout: unknown, base: string) => p.request.post('/api/page-editor/save', { data: { target: { kind: 'footerTop' }, layout, base, publish: true } })
    const empty = { root: { props: {} }, content: [] }
    const adminCtx = await browser.newContext({ baseURL })
    await addLabCookie(adminCtx, baseURL)
    const admin = await adminCtx.newPage()
    try {
      await signIn(admin, 'admin')
      await save(admin, empty, await current(admin)) // start from an empty footer top
      await page.goto('/admin/page-editor?zone=footer-top')
      await expect(page.getByRole('heading', { level: 1, name: 'Announcement bar' })).toBeVisible()
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.screenshot({ path: '.superpowers/sdd/2026-11-14-ccm-lab-07b-puck-editor/task-8.png' })

      const r1 = await save(page, text('Pledge drive is on!'), await current(page))
      expect(await r1.text()).toContain('version')
      await expect(async () => {
        const html = await (await page.request.get('/listen')).text()
        expect(html).toMatch(/<aside[^>]*aria-label="Announcement"[\s\S]*Pledge drive is on!/)
      }).toPass({ timeout: 20_000 })

      // An admin adds an Embed; an editor can neither remove it nor null the layout.
      const withEmbed = { root: { props: {} }, content: [{ type: 'Embed', props: { id: 'fe', url: '', html: '<p>x</p>', title: 'x', height: 200, width: 'normal' } }] }
      expect((await save(admin, withEmbed, await current(admin))).status()).toBe(200)
      expect((await save(page, empty, await current(page))).status()).toBe(400)
      const nulled = await page.request.post('/api/globals/footerTop', { data: { layout: null } })
      expect(nulled.ok()).toBe(false)
    } finally {
      await save(admin, empty, await current(admin))
      await adminCtx.close()
    }
    await expect(async () => {
      expect(await (await page.request.get('/listen')).text()).not.toContain('aria-label="Announcement"')
    }).toPass({ timeout: 20_000 })
  })
  test('show extras: an editor adds modules to a show page, a stale save is refused, and the Shows form opens the editor', async ({ page, context, baseURL }) => {
    test.setTimeout(120_000)
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const show = (await (await page.request.get('/api/shows?where[slug][equals]=wake-up&depth=0')).json()).docs[0] as { id: number; name: string }
    const extrasUpdatedAt = async () => ((await (await page.request.get(`/api/showExtras?where[show][equals]=${show.id}&depth=0`)).json()).docs[0]?.updatedAt as string | undefined) ?? 'new'
    const layout = (t: string) => ({ root: { props: {} }, content: [
      { type: 'Text', props: { id: 'se1', text: `<p>${t}</p>`, width: 'normal' } },
      { type: 'Buttons', props: { id: 'se2', items: [{ label: 'Extras link', href: '/schedule', style: 'primary' }], width: 'normal' } },
    ] })
    const empty = { root: { props: {} }, content: [] }
    const save = (l: unknown, base: string) => page.request.post('/api/page-editor/save', { data: { target: { kind: 'show', id: show.id }, layout: l, base, publish: true } })
    try {
      const base0 = await extrasUpdatedAt()
      const r1 = await save(layout('Extras test'), base0)
      expect(r1.status()).toBe(200)
      await expect(async () => {
        const html = await (await page.request.get('/shows/wake-up')).text()
        const at = html.indexOf('aria-label="More about this show"')
        expect(at).toBeGreaterThan(-1)
        expect(html.indexOf('Extras test')).toBeGreaterThan(at)
        expect(html.indexOf('Latest episodes')).toBeGreaterThan(html.indexOf('Extras test'))
      }).toPass({ timeout: 20_000 })
      const stale = await save(layout('Old tab'), base0)
      expect(stale.status()).toBe(409)
      await page.goto('/shows/wake-up')
      await page.setViewportSize({ width: 1280, height: 900 })
      // Extras start at the show column's left edge (not centred in a 46rem column).
      const left = async (sel: string) => (await page.locator(sel).first().boundingBox())!.x
      expect(Math.abs((await left('.show__extras .blk')) - (await left('.show__head')))).toBeLessThan(1)
      await page.screenshot({ path: '.superpowers/sdd/2026-11-14-ccm-lab-07b-puck-editor/toolbar2-showextras.png', fullPage: true })
      await page.getByRole('link', { name: 'Edit page' }).click()
      await expect(page).toHaveURL(new RegExp(`/admin/page-editor\\?show=${show.id}`))
      await expect(page.frameLocator('iframe').first().getByText('Extras test')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Publish changes' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Save draft' })).toHaveCount(0)
      await page.screenshot({ path: '.superpowers/sdd/2026-11-14-ccm-lab-07b-puck-editor/showextras-editor.png' })
      await page.goto(`/admin/collections/shows/${show.id}`)
      await page.getByRole('link', { name: 'Edit page' }).click()
      await expect(page).toHaveURL(new RegExp(`/admin/page-editor\\?show=${show.id}`))
      await expect(page.getByText(`Show page · ${show.name}`).first()).toBeVisible()
      await page.goto('/admin/collections/shows/create')
      await expect(page.getByText('Save the show first, then edit its page')).toBeVisible()
    } finally {
      await save(empty, await extrasUpdatedAt())
    }
    await expect(async () => {
      expect(await (await page.request.get('/shows/wake-up')).text()).not.toContain('More about this show')
    }).toPass({ timeout: 20_000 })
  })
  test('Text style, brand colour and highlight: survive Publish and render on the public page; Paragraph turns a heading back into text; the toolbar stays in view', async ({ page, context, baseURL }) => {
    test.setTimeout(120_000)
    await addLabCookie(context, baseURL)
    await page.emulateMedia({ colorScheme: 'dark' })
    await signIn(page, 'editor')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    const latest = async () => ((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { updatedAt: string; layout: { content: { props: { text: string } }[] } })
    const tool = (title: string) => page.locator(`[class*="RichTextMenu"] button[title="${title}"]:visible`).first()
    const style = page.locator('select[aria-label="Text style"]:visible').first()
    const publicHtml = async () => (await (await page.request.get('/our-story')).text())
    await page.setViewportSize({ width: 1600, height: 900 })
    try {
      await page.goto(`/admin/page-editor?page=${story.id}`)
      const preview = page.frameLocator('iframe').first()
      await preview.getByText('We began in 1999.').click()
      const box = page.getByRole('textbox').first()

      // Heading, then Paragraph: back to body text.
      await box.click()
      await style.selectOption('h2')
      await expect(preview.locator('.blk-text h2')).toHaveText('We began in 1999.')
      await expect(style).toHaveValue('h2')
      await style.selectOption('p')
      await expect(preview.locator('.blk-text h2')).toHaveCount(0)
      await expect(preview.locator('.blk-text p')).toHaveText('We began in 1999.')

      // Navy text and a gold highlight, stored as classes.
      await box.click()
      await page.keyboard.press('ControlOrMeta+A')
      await tool('Text colour').click()
      await expect(page.getByRole('group', { name: 'Text colour' }).getByRole('button')).toHaveText(['Default', 'Navy', 'Red', 'Green', 'Sky', 'Gold'])
      await page.getByRole('group', { name: 'Text colour' }).getByRole('button', { name: 'Navy' }).click()
      await tool('Highlight').click()
      await page.getByRole('group', { name: 'Highlight' }).getByRole('button', { name: 'Gold' }).click()
      await expect(preview.locator('.blk-text .tc-navy')).toHaveCount(1)
      await expect(preview.locator('.blk-text .hl-gold')).toHaveCount(1)
      await page.screenshot({ path: '.superpowers/sdd/2026-11-16-ccm-lab-07c-staff-admin/toolbar-dark.png' })
      await page.getByRole('button', { name: /^Publish/ }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Published' })).toBeVisible()
      expect((await latest()).layout.content[0].props.text).toMatch(/class="tc-navy"/)
      expect((await latest()).layout.content[0].props.text).toMatch(/class="hl-gold"/)
      await expect.poll(async () => /class="tc-navy"/.test(await publicHtml()) && /class="hl-gold"/.test(await publicHtml()), { timeout: 15_000 }).toBe(true)
      await page.goto('/our-story')
      await expect(page.locator('.blk-text .tc-navy').first()).toHaveCSS('color', 'rgb(31, 47, 102)')
      await expect(page.locator('.blk-text .hl-gold').first()).toHaveCSS('background-color', 'rgb(255, 224, 138)')

      // A long module: scroll the fields panel to its end; the toolbar is still on screen.
      const long = { root: { props: {} }, content: [{ type: 'Text', props: { id: 'long', text: Array.from({ length: 40 }, (_, i) => `<p>Line ${i + 1}</p>`).join(''), width: 'normal' } }] }
      expect((await page.request.post('/api/page-editor/save', { data: { target, layout: long, base: (await latest()).updatedAt, publish: false } })).ok()).toBe(true)
      await page.goto(`/admin/page-editor?page=${story.id}`)
      await page.frameLocator('iframe').first().getByText('Line 1', { exact: true }).click()
      await page.getByRole('textbox').first().click({ position: { x: 20, y: 10 } })
      await page.getByRole('textbox').first().evaluate((el) => {
        let p = el.parentElement
        while (p && !(p.scrollHeight > p.clientHeight && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement
        p?.scrollTo(0, p.scrollHeight)
      })
      await expect(page.locator('select[aria-label="Text style"]:visible').first()).toBeInViewport()
    } finally {
      await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: (await latest()).updatedAt, publish: true } })
    }
  })

  test('preview: Latest videos play icons keep their size and colour; an empty People heading shows nothing', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    await page.route('**/api/blocks/playlist*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ videos: [
      { videoId: 'aaaaaaaaaaa', title: 'One', publishedAt: '2026-11-10T12:00:00Z', thumbnail: '' },
      { videoId: 'bbbbbbbbbbb', title: 'Two', publishedAt: '2026-11-09T12:00:00Z', thumbnail: '' },
      { videoId: 'ccccccccccc', title: 'Three', publishedAt: '2026-11-08T12:00:00Z', thumbnail: '' },
    ] }) }))
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    const base = async () => ((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { updatedAt: string }).updatedAt
    const layout = { root: { props: {} }, content: [
      { type: 'LatestVideos', props: { id: 'lv', url: 'https://www.youtube.com/playlist?list=PLtest1234567', title: 'Latest videos', count: 3, width: 'wide' } },
      { type: 'People', props: { id: 'pp', section: null, title: '', showHeadings: true, width: 'normal' } },
      { type: 'Links', props: { id: 'ln', title: '', items: [{ label: 'A link', href: '/' }], width: 'normal' } },
      { type: 'Documents', props: { id: 'dc', title: '', items: [], width: 'normal' } },
      { type: 'LatestVideos', props: { id: 'lv2', url: 'https://www.youtube.com/playlist?list=PLtest1234567', title: '', count: 3, width: 'wide' } },
    ] }
    expect((await page.request.post('/api/page-editor/save', { data: { target, layout, base: await base(), publish: false } })).ok()).toBe(true)
    try {
      await page.setViewportSize({ width: 1600, height: 900 })
      await page.goto(`/admin/page-editor?page=${story.id}&from=home`)
      const preview = page.frameLocator('iframe').first()
      const play = preview.locator('.embed__play').first()
      await expect(play).toBeVisible()
      const box = (await play.boundingBox())!
      expect(box.width).toBeLessThanOrEqual(72) // 4rem at most, after the preview's zoom
      await expect(play).toHaveCSS('background-color', 'rgb(108, 199, 254)')
      await expect(preview.locator('.blk-people h2')).toHaveCount(0)
      // Links, Documents, People and Latest videos have no inline heading field: an empty heading shows no "Heading" placeholder
      await expect(preview.locator('.blk-links')).toBeVisible()
      await expect(preview.getByText('Heading', { exact: true })).toHaveCount(0)
    } finally {
      await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: await base(), publish: true } })
    }
  })
})
