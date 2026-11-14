import { describe, expect, it } from 'vitest'
import { lexicalToLayout, pageLinkHref, unsupportedNodes } from '@/lib/blocks/fromLexical'

const para = (text: string) => ({ type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', children: [{ type: 'text', text, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }] })
const doc = (...children: unknown[]) => ({ root: { type: 'root', format: '', indent: 0, version: 1, direction: 'ltr', children } })

describe('lexicalToLayout', () => {
  it('turns rich text into one Text block holding its HTML', () => {
    const l = lexicalToLayout(doc(para('We began in 1999.')))!
    expect(l.content).toHaveLength(1)
    expect(l.content[0]).toMatchObject({ type: 'Text', props: { width: 'normal' } })
    expect(String(l.content[0].props.text)).toContain('We began in 1999.')
    expect(String(l.content[0].props.text)).toMatch(/^<p/)
  })
  it('returns null for empty or missing content', () => {
    expect(lexicalToLayout(null)).toBeNull()
    expect(lexicalToLayout(doc())).toBeNull()
    expect(lexicalToLayout(doc(para('')))).toBeNull()
  })
})

const link = (fields: Record<string, unknown>, text = 'our story') => ({
  type: 'link', format: '', indent: 0, version: 3, direction: 'ltr', id: 'l1', fields,
  children: [{ type: 'text', text, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }],
})
const paraWith = (...children: unknown[]) => ({ type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', children })

describe('internal links', () => {
  it('point at the linked page (secure pages under /secure)', () => {
    const story = { relationTo: 'pages', value: { id: 8, url: 'our-story', kind: 'page' } }
    const l = lexicalToLayout(doc(paraWith(link({ linkType: 'internal', doc: story, newTab: false }))), { internalDocToHref: pageLinkHref })!
    expect(String(l.content[0].props.text)).toContain('<a href="/our-story">our story</a>')
    expect(pageLinkHref({ linkNode: { fields: { linkType: 'internal', doc: { relationTo: 'pages', value: { id: 3, url: 'volunteers', kind: 'secure' } } } } } as never)).toBe('/secure/volunteers')
    // An unpopulated or unknown target can't be resolved.
    expect(pageLinkHref({ linkNode: { fields: { linkType: 'internal', doc: { relationTo: 'pages', value: 8 } } } } as never)).toBe('#')
  })
  it('custom links keep their URL', () => {
    const l = lexicalToLayout(doc(paraWith(link({ linkType: 'custom', url: 'https://example.org/x', newTab: false }, 'site'))), { internalDocToHref: pageLinkHref })!
    expect(String(l.content[0].props.text)).toContain('href="https://example.org/x"')
  })
})

describe('unsupportedNodes', () => {
  it('finds uploads, tables and other nodes a Text module can’t hold, anywhere in the tree', () => {
    const upload = { type: 'upload', version: 3, format: '', relationTo: 'media', value: 4, fields: null, id: 'u1' }
    expect(unsupportedNodes(doc(para('Hi'), upload))).toEqual(['upload'])
    expect(unsupportedNodes(doc({ type: 'table', version: 1, children: [] }, { type: 'upload' }))).toEqual(['table', 'upload'])
    expect(unsupportedNodes(doc({ type: 'list', version: 1, children: [{ type: 'listitem', version: 1, children: [{ type: 'upload' }] }] }))).toEqual(['upload'])
    expect(unsupportedNodes(doc(para('Hi'), paraWith(link({ linkType: 'custom', url: 'https://x.org' }))))).toEqual([])
    expect(unsupportedNodes(null)).toEqual([])
  })
})
