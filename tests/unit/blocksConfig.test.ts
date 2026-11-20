import { describe, expect, it } from 'vitest'
import { buildBlocksConfig } from '@/blocks/config'
import { COLUMN_BLOCKS } from '@/lib/blocks/schema'

describe('buildBlocksConfig', () => {
  it('registers the core modules in the Core tab with a Size option each', () => {
    const c = buildBlocksConfig({ role: 'editor' })
    for (const name of ['Text', 'TextImage', 'Image', 'Buttons', 'Links', 'Documents', 'People', 'SideNav']) {
      expect(c.components[name], name).toBeDefined()
      expect(c.components[name].fields?.width).toMatchObject({ type: 'custom', label: 'Size' })
    }
    expect(c.categories?.core?.components).toEqual(['Text', 'Image', 'Buttons', 'Links', 'Documents', 'People', 'SideNav', 'Form'])
  })
  it('Text + image: same rich text as Text, the media field, a side and a size (defaults: right, small)', () => {
    const c = buildBlocksConfig({ role: 'editor' })
    const ti = c.components.TextImage
    expect(ti.label).toBe('Text + image')
    expect(ti.fields?.text).toBe(c.components.Text.fields?.text)
    expect(ti.fields?.image).toMatchObject({ type: 'custom', label: 'Image' })
    expect(ti.fields?.side).toMatchObject({ type: 'radio', options: [{ label: 'Image on the left', value: 'left' }, { label: 'Image on the right', value: 'right' }] })
    expect(ti.fields?.imageSize).toMatchObject({ type: 'radio', options: [{ value: 'small' }, { value: 'medium' }] })
    expect(ti.defaultProps).toMatchObject({ side: 'right', imageSize: 'small', image: null })
  })
  it('uses plain module names and a custom media field that stores the same pick', () => {
    const c = buildBlocksConfig({ role: 'admin' })
    const names = Object.fromEntries(Object.entries(c.components).map(([k, v]) => [k, v.label]))
    expect(names).toMatchObject({ Documents: 'Documents (PDFs)', People: 'People (staff)', SideNav: 'Side menu', YouTube: 'YouTube video or playlist', Vimeo: 'Vimeo video', LatestVideos: 'Latest videos', GoogleMap: 'Map', Donate: 'Zeffy form', Embed: 'Embed (admins)' })
    expect(c.components.Image.fields?.image).toMatchObject({ type: 'custom', label: 'Image' })
  })
  it('the Text toolbar offers only what the sanitizer keeps: headings 2–4, left/center/right alignment, no code', () => {
    const text = buildBlocksConfig({ role: 'editor' }).components.Text.fields?.text
    expect(text).toMatchObject({ type: 'richtext', options: { heading: { levels: [2, 3, 4] }, code: false, codeBlock: false, textAlign: { alignments: ['left', 'center', 'right'] } } })
    expect(text).toHaveProperty('renderMenu')
    expect(text).toHaveProperty('renderInlineMenu')
  })
  it('the heading of Links, Documents, People and Latest videos is a plain panel field, not contentEditable (no placeholder in the preview)', () => {
    const c = buildBlocksConfig({ role: 'editor' })
    for (const name of ['Links', 'Documents', 'People', 'LatestVideos']) {
      const f = c.components[name].fields?.title as { type?: string; label?: string; contentEditable?: boolean; placeholder?: string }
      expect(f, name).toMatchObject({ type: 'text', label: 'Heading' })
      expect(f.contentEditable, name).toBeFalsy()
      expect(f.placeholder, name).toBeUndefined()
    }
  })
  it('Catholic tab holds the Donate module', () => {
    expect(buildBlocksConfig({ role: 'editor' }).categories?.catholic?.components).toEqual(['Donate', 'PrayerIntentions', 'UpcomingEvents', 'TodayInTheChurch'])
    expect((buildBlocksConfig({ role: 'editor' }).categories as Record<string, { components?: string[] }>).news?.components).toEqual(['LatestNews'])
  })
  it('Embed is insertable for admins only; editors keep a read-only Embed so existing ones still show', () => {
    const editor = buildBlocksConfig({ role: 'editor' })
    const admin = buildBlocksConfig({ role: 'admin' })
    expect(admin.categories?.social?.components).toContain('Embed')
    expect(editor.categories?.social?.components).not.toContain('Embed')
    expect(editor.components.Embed?.permissions).toMatchObject({ insert: false, edit: false })
    expect(buildBlocksConfig({ role: 'public' }).components.Embed).toBeDefined()
  })
  it('Sections is the first tray category (Headline, Cards, Text + image, Columns); footer and show zones drop only People and Side menu', () => {
    const c = buildBlocksConfig({ role: 'editor' })
    expect(Object.keys(c.categories!)[0]).toBe('sections')
    expect(c.categories?.sections).toEqual({ title: 'Sections', components: ['Headline', 'Cards', 'TextImage', 'Columns'] })
    for (const zone of ['footer-top', 'show'] as const) {
      const z = buildBlocksConfig({ role: 'editor', zone })
      expect(z.categories?.sections?.components).toContain('Headline')
      expect(z.categories?.core?.components).toEqual(['Text', 'Image', 'Buttons', 'Links', 'Documents'])
      expect(z.components.People).toBeUndefined()
    }
  })
  it('Headline: image, contentEditable title, short line, button, Short/Tall and Left/Centre; always full width (no Size field)', () => {
    const h = buildBlocksConfig({ role: 'editor' }).components.Headline
    expect(h.label).toBe('Headline')
    expect(h.fields).not.toHaveProperty('width')
    expect(h.fields?.image).toMatchObject({ type: 'custom' })
    expect(h.fields?.title).toMatchObject({ type: 'text', contentEditable: true })
    expect(h.fields?.subtitle).toMatchObject({ type: 'textarea' })
    expect(h.fields?.buttonHref).toMatchObject({ type: 'custom', label: 'Button goes to' })
    expect(h.fields?.height).toMatchObject({ type: 'radio', options: [{ label: 'Short', value: 'short' }, { label: 'Tall', value: 'tall' }] })
    expect(h.fields?.align).toMatchObject({ type: 'radio', options: [{ label: 'Left', value: 'left' }, { label: 'Centre', value: 'center' }] })
  })
  it('Cards: two to four items with picture, title, text, link and link words; With images / Text only; fixed Wide', () => {
    const k = buildBlocksConfig({ role: 'editor' }).components.Cards
    expect(k.fields).not.toHaveProperty('width')
    expect(k.fields?.items).toMatchObject({ type: 'array', min: 2, max: 4 })
    expect(Object.keys((k.fields?.items as { arrayFields: object }).arrayFields)).toEqual(['image', 'title', 'text', 'href', 'linkLabel'])
    expect((k.fields?.items as { defaultItemProps: { linkLabel: string } }).defaultItemProps.linkLabel).toBe('Learn more')
    expect(k.fields?.style).toMatchObject({ type: 'radio', options: [{ label: 'With images', value: 'images' }, { label: 'Text only', value: 'text' }] })
    expect((k.defaultProps as { items: unknown[] }).items).toHaveLength(2)
  })
  it('neither Headline nor Cards may go in a column', () => {
    const c = buildBlocksConfig({ role: 'admin' })
    for (const slot of ['col1', 'col2', 'col3']) {
      const allow = (c.components.Columns.fields as Record<string, { allow: string[] }>)[slot].allow
      expect(allow).not.toContain('Headline')
      expect(allow).not.toContain('Cards')
    }
  })
  it('People: the heading is edited in the side panel only, so an empty heading shows nothing in the preview', () => {
    expect(buildBlocksConfig({ role: 'editor' }).components.People.fields?.title).toEqual({ type: 'text', label: 'Heading' })
  })
})

describe('Today in the Church module', () => {
  it('is offered on pages and show pages, never in the footer top', () => {
    const show = buildBlocksConfig({ role: 'editor', zone: 'show' })
    expect(show.components.TodayInTheChurch).toBeDefined()
    expect(show.categories?.catholic?.components).toEqual(['Donate', 'TodayInTheChurch'])
    const footer = buildBlocksConfig({ role: 'editor', zone: 'footer-top' })
    expect(footer.components.TodayInTheChurch).toBeUndefined()
    expect(footer.categories?.catholic?.components).toEqual(['Donate'])
  })
})

describe('Form module', () => {
  it('is offered on pages only (not footer-top or show zones) and never in Columns', () => {
    const c = buildBlocksConfig({ role: 'editor' })
    expect(c.components.Form).toBeDefined()
    expect(c.categories?.core?.components).toContain('Form')
    expect(COLUMN_BLOCKS).not.toContain('Form')
    for (const zone of ['footer-top', 'show'] as const) {
      const z = buildBlocksConfig({ role: 'editor', zone })
      expect(z.components.Form).toBeUndefined()
      expect(z.categories?.core?.components).not.toContain('Form')
    }
  })
})
