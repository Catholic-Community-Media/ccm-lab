import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@payloadcms/ui', () => ({ useField: () => ({ value: 'bell', setValue: () => {} }) }))
const { IconPickerField } = await import('@/components/admin/announcement/IconPickerField')

describe('IconPickerField', () => {
  it('shows all 15 choices as radios with their icons, the stored one checked', () => {
    const html = renderToStaticMarkup(createElement(IconPickerField, { path: 'icon' }))
    expect(html.match(/type="radio"/g)).toHaveLength(15)
    expect(html.match(/<svg/g)).toHaveLength(14) // None has no icon
    expect(html).toMatch(/<input[^>]*checked=""[^>]*value="bell"/)
    expect(html).toContain('>Celebrate<')
  })
})
