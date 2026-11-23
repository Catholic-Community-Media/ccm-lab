import { describe, expect, it } from 'vitest'
import { storyHtml } from '@/lib/news/storyHtml'

const root = (children: unknown[]) => ({ root: { type: 'root', version: 1, direction: null, format: '', indent: 0, children } })
const para = (children: unknown[]) => ({ type: 'paragraph', version: 1, direction: null, format: '', indent: 0, textFormat: 0, children })
const text = (t: string, $?: Record<string, string>) => ({ type: 'text', version: 1, text: t, format: 0, detail: 0, mode: 'normal', style: '', ...($ ? { $ } : {}) })
const ctx = { storyId: 7, storyUpdatedAt: '2026-11-23T19:00:00.000Z' }

describe('storyHtml', () => {
  it('Story photo block → figure with the inline image, caption · credit', () => {
    const body = root([{ type: 'block', version: 2, format: '', fields: { id: 'abc', blockType: 'storyPhoto', photo: { id: 3, alt: 'Bishop', updatedAt: '2026-11-20T10:00:00.000Z' }, shape: 'square', caption: 'Ordination Mass', credit: 'CCM Photo' } }])
    const html = storyHtml(body, ctx)
    expect(html).toContain(`<figure class="story-photo story-photo--square">`)
    expect(html).toContain(`src="/api/news-image/7/inline-abc?v=${Date.parse(ctx.storyUpdatedAt)}-${Date.parse('2026-11-20T10:00:00.000Z')}"`)
    expect(html).toContain('alt="Bishop"')
    expect(html).toContain('<span class="news-photo-credit news-photo-at--bottom-left">CCM Photo</span>')
    expect(html).toContain('<figcaption>Ordination Mass</figcaption>')
  })
  it('caption text is escaped', () => {
    const body = root([{ type: 'block', version: 2, format: '', fields: { id: 'x', blockType: 'storyPhoto', photo: { id: 3, alt: '', updatedAt: '' }, shape: 'wide', caption: '<script>', credit: '' } }])
    expect(storyHtml(body, ctx)).toContain('&lt;script&gt;')
  })
  it('highlight → brand mark classes only', () => {
    const html = storyHtml(root([para([text('Pray', { highlight: 'gold' }), text(' now', { highlight: 'evil' })])]), ctx)
    expect(html).toContain('<mark class="hl-gold">Pray</mark>')
    expect(html).not.toContain('evil')
  })
  it('older stories with plain uploads still render an image', () => {
    const html = storyHtml(root([{ type: 'upload', version: 3, format: '', relationTo: 'media', value: { id: 3, url: '/api/media/file/a.jpg?v=1', alt: 'A', width: 100, height: 50, mimeType: 'image/jpeg', filename: 'a.jpg' }, fields: {} }]), ctx)
    expect(html).toContain('src="/api/media/file/a.jpg?v=1"')
  })
})
