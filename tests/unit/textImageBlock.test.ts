import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TextImageBlock } from '@/blocks/TextImage'

const image = { id: 1, url: '/media/a.png', alt: 'A', width: 400, height: 300, filename: 'a.png', mimeType: 'image/png' }
const html = (p: Parameters<typeof TextImageBlock>[0]) => renderToStaticMarkup(createElement(TextImageBlock, p))

describe('TextImageBlock', () => {
  it('renders nothing publicly when both text and image are empty, but text-only still renders', () => {
    expect(html({ text: null, image: null })).toBe('')
    expect(html({ text: '', image: null })).toBe('')
    expect(html({ text: createElement('p', null, 'Only text'), image: null })).toContain('Only text')
    expect(html({ text: createElement('p', null, 'Only text'), image: null })).not.toContain('<figure')
  })
  it('floats the image to the chosen side at the chosen size, with a muted caption under it', () => {
    const out = html({ text: createElement('p', null, 'T'), image, caption: 'Cap', side: 'left', imageSize: 'medium' })
    expect(out).toContain('blk-textimage--left')
    expect(out).toContain('blk-textimage--medium')
    expect(out).toMatch(/<figure class="blk-textimage__figure"><img src="\/media\/a.png" alt="A"[^>]*><figcaption>Cap<\/figcaption><\/figure><p>T<\/p>/)
    // Defaults (and unknown values): right, small.
    expect(html({ text: 'x', image, side: 'nope' as never })).toContain('blk-textimage--right blk-textimage--small')
  })
  it('shows the friendly warning in the editor when there is no image', () => {
    expect(html({ text: null, image: null, editing: true })).toContain('Choose or upload an image.')
  })
})
