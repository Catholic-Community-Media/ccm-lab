import { expect, test } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

test.describe('edit log (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')

  test('each editor save adds one row; autosaves collapse; nobody can create rows over REST', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const me = (await (await page.request.get('/api/users/me')).json()).user as { id: number }
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    const target = { kind: 'page', id: story.id }
    const base = async () => ((await (await page.request.get(`/api/pages/${story.id}?depth=0&draft=true`)).json()) as { updatedAt: string }).updatedAt
    const save = async (publish: boolean, autosave = false) =>
      expect((await page.request.post('/api/page-editor/save', { data: { target, layout: story.layout, base: await base(), publish, autosave } })).ok()).toBe(true)
    const mine = async () => {
      const q = `where[and][0][user][equals]=${me.id}&where[and][1][target][equals]=page&where[and][2][targetId][equals]=${story.id}&sort=-updatedAt&limit=1&depth=0`
      return (await (await page.request.get(`/api/editLog?${q}`)).json()) as { totalDocs: number; docs: { action: string; label: string }[] }
    }
    try {
      const before = (await mine()).totalDocs
      await save(false)
      const afterDraft = await mine()
      expect(afterDraft.totalDocs).toBe(before + 1)
      expect(afterDraft.docs[0]).toMatchObject({ action: 'draft', label: story.name })
      await save(false, true)
      await save(false, true)
      const afterAutos = await mine()
      expect(afterAutos.totalDocs).toBe(before + 2)
      expect(afterAutos.docs[0].action).toBe('autosave')
      const created = await page.request.post('/api/editLog', { data: { target: 'page', targetId: 1, label: 'x', action: 'draft' } })
      expect(created.status()).toBe(403)
    } finally {
      await save(true)
    }
    expect((await mine()).docs[0].action).toBe('publish')
  })
})
