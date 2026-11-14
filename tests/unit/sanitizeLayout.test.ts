import { describe, expect, it } from 'vitest'
import { sanitizeLayout, sanitizeRichHtml } from '@/lib/blocks/sanitize'

describe('sanitizeRichHtml', () => {
  it('keeps simple formatting and safe links', () => {
    expect(sanitizeRichHtml('<p><strong>Hi</strong> <a href="https://x.org">x</a></p>')).toBe('<p><strong>Hi</strong> <a href="https://x.org">x</a></p>')
    expect(sanitizeRichHtml('<h2>T</h2><ul><li>a</li></ul>')).toBe('<h2>T</h2><ul><li>a</li></ul>')
  })
  it('strips scripts, event handlers, javascript: links and styles', () => {
    expect(sanitizeRichHtml('<p onclick="x()">a<script>alert(1)</script></p>')).toBe('<p>a</p>')
    expect(sanitizeRichHtml('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>')
    expect(sanitizeRichHtml('<p style="color:red">a</p>')).toBe('<p>a</p>')
  })
  it('adds rel to links that open a new tab', () => {
    expect(sanitizeRichHtml('<a href="https://x.org" target="_blank">x</a>')).toBe('<a href="https://x.org" target="_blank" rel="noopener noreferrer">x</a>')
  })
})

describe('sanitizeLayout', () => {
  it('sanitizes rich fields of Text blocks only', () => {
    const l = { root: { props: {} }, content: [
      { type: 'Text', props: { id: 'a', text: '<p>a<script>x</script></p>' } },
      { type: 'Buttons', props: { id: 'b', items: [] } },
    ] }
    expect(sanitizeLayout(l).content[0].props.text).toBe('<p>a</p>')
  })
})
