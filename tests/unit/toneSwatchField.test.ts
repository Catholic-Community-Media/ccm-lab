import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@payloadcms/ui', () => ({ useField: () => ({ value: 'rose', setValue: () => {} }) }))
const { ToneSwatchField } = await import('@/components/admin/announcement/ToneSwatchField')

describe('ToneSwatchField', () => {
  it('offers the seven styles as swatches, the stored one checked', () => {
    const html = renderToStaticMarkup(createElement(ToneSwatchField, { path: 'tone' }))
    expect(html.match(/type="radio"/g)).toHaveLength(7)
    expect(html).toMatch(/<input[^>]*checked=""[^>]*value="rose"/)
    for (const l of ['Info', 'Urgent', 'Gold', 'Violet', 'Rose', 'Green', 'Today’s liturgical color']) expect(html).toContain(`>${l}<`)
    expect(html).toContain('linear-gradient(90deg')
  })
})
