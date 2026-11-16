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
  it('keeps left/center/right alignment on paragraphs, h2-h4 and quotes, and nothing else', () => {
    expect(sanitizeRichHtml('<p style="text-align: center">a</p>')).toBe('<p style="text-align:center">a</p>')
    expect(sanitizeRichHtml('<h3 style="text-align:right">a</h3><blockquote style="text-align:left"><p>q</p></blockquote>')).toBe('<h3 style="text-align:right">a</h3><blockquote style="text-align:left"><p>q</p></blockquote>')
    expect(sanitizeRichHtml('<p style="color:red; text-align:center; position:fixed">a</p>')).toBe('<p style="text-align:center">a</p>')
    expect(sanitizeRichHtml('<p style="text-align:justify">a</p>')).toBe('<p>a</p>')
    expect(sanitizeRichHtml('<p style="color:red">a</p>')).toBe('<p>a</p>')
    expect(sanitizeRichHtml('<li style="text-align:center">a</li><a style="text-align:center" href="/x">b</a>')).toBe('<li>a</li><a href="/x">b</a>')
  })
  it('adds rel to links that open a new tab', () => {
    expect(sanitizeRichHtml('<a href="https://x.org" target="_blank">x</a>')).toBe('<a href="https://x.org" target="_blank" rel="noopener noreferrer">x</a>')
  })
  it('keeps exactly the brand colour and highlight classes on span/mark, and strips every other class and inline colour', () => {
    expect(sanitizeRichHtml('<p><span class="tc-navy">a</span><mark class="hl-gold">b</mark></p>')).toBe('<p><span class="tc-navy">a</span><mark class="hl-gold">b</mark></p>')
    expect(sanitizeRichHtml('<p><span class="tc-navy foo" style="color:red">a</span></p>')).toBe('<p><span class="tc-navy">a</span></p>')
    expect(sanitizeRichHtml('<p><span style="color:red;font-size:30px">a</span><span class="foo">b</span></p>')).toBe('<p>ab</p>')
    expect(sanitizeRichHtml('<p><mark>a</mark><mark class="hl-purple">b</mark><span class="hl-gold">c</span><mark class="tc-navy">d</mark></p>')).toBe('<p>abcd</p>')
    expect(sanitizeRichHtml('<p><span><span class="tc-red">n</span></span><span class="tc-sky">s</span></p>')).toBe('<p><span class="tc-red">n</span><span class="tc-sky">s</span></p>')
    expect(sanitizeRichHtml('<p class="tc-navy">x</p><h2 class="hl-gold">y</h2>')).toBe('<p>x</p><h2>y</h2>')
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
  it('sanitizes Text + image text too, and stores empty rich text as an empty string', () => {
    const l = { root: { props: {} }, content: [
      { type: 'TextImage', props: { id: 'a', text: '<p onclick="x()">a<script>x</script></p>' } },
      { type: 'TextImage', props: { id: 'b', text: '<p></p><p> &nbsp;</p>' } },
      { type: 'Text', props: { id: 'c', text: '<p><script>x</script></p>' } },
      { type: 'Text', props: { id: 'd', text: '<hr>' } },
    ] }
    const out = sanitizeLayout(l).content.map((b) => b.props.text)
    expect(out).toEqual(['<p>a</p>', '', '', '<hr />'])
  })
})
