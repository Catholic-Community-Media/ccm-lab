import { describe, expect, it } from 'vitest'
import { buildBlocksConfig } from '@/blocks/config'

describe('buildBlocksConfig', () => {
  it('registers the core modules in the Core tab with a Size option each', () => {
    const c = buildBlocksConfig({ role: 'editor' })
    for (const name of ['Text', 'Image', 'Buttons', 'Links', 'Documents', 'People', 'SideNav']) {
      expect(c.components[name], name).toBeDefined()
      expect(c.components[name].fields?.width).toMatchObject({ type: 'custom', label: 'Size' })
    }
    expect(c.categories?.core?.components).toEqual(['Text', 'Image', 'Buttons', 'Links', 'Documents', 'People', 'SideNav'])
  })
  it('uses plain module names and a custom media field that stores the same pick', () => {
    const c = buildBlocksConfig({ role: 'admin' })
    const names = Object.fromEntries(Object.entries(c.components).map(([k, v]) => [k, v.label]))
    expect(names).toMatchObject({ Documents: 'Documents (PDFs)', People: 'People (staff)', SideNav: 'Side menu', YouTube: 'YouTube video or playlist', Vimeo: 'Vimeo video', LatestVideos: 'Latest videos', GoogleMap: 'Map', Donate: 'Donate button', Embed: 'Embed (admins)' })
    expect(c.components.Image.fields?.image).toMatchObject({ type: 'custom', label: 'Image' })
  })
  it('the Text toolbar offers only what the sanitizer keeps: headings 2–4, left/center/right alignment, no code', () => {
    const text = buildBlocksConfig({ role: 'editor' }).components.Text.fields?.text
    expect(text).toMatchObject({ type: 'richtext', options: { heading: { levels: [2, 3, 4] }, code: false, codeBlock: false, textAlign: { alignments: ['left', 'center', 'right'] } } })
    expect(text).toHaveProperty('renderMenu')
    expect(text).toHaveProperty('renderInlineMenu')
  })
  it('Catholic tab holds the Donate module', () => {
    expect(buildBlocksConfig({ role: 'editor' }).categories?.catholic?.components).toEqual(['Donate'])
  })
  it('Embed is insertable for admins only; editors keep a read-only Embed so existing ones still show', () => {
    const editor = buildBlocksConfig({ role: 'editor' })
    const admin = buildBlocksConfig({ role: 'admin' })
    expect(admin.categories?.social?.components).toContain('Embed')
    expect(editor.categories?.social?.components).not.toContain('Embed')
    expect(editor.components.Embed?.permissions).toMatchObject({ insert: false, edit: false })
    expect(buildBlocksConfig({ role: 'public' }).components.Embed).toBeDefined()
  })
})
