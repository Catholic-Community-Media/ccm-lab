import { describe, expect, it } from 'vitest'
import { cleanPastedHtml } from '@/lib/blocks/paste'
import { Highlight, RICH_EXTENSIONS, TextColor, richSelector } from '@/blocks/richExtensions'
import { buildBlocksConfig } from '@/blocks/config'

describe('cleanPastedHtml', () => {
  it('drops colours, fonts and sizes but keeps bold, italic and alignment', () => {
    const html = '<p style="text-align:center;color:#ff0000;font-family:Arial;font-size:11pt"><span style="font-weight:700;color:#000000">Bold</span> <span style="font-style:italic;background-color:yellow">it</span></p>'
    expect(cleanPastedHtml(html)).toBe('<p style="text-align:center"><span style="font-weight:700">Bold</span> <span style="font-style:italic">it</span></p>')
  })
  it('removes Word and Docs noise: comments, style blocks, meta, o:p, font tags and foreign classes', () => {
    const html = '<meta charset="utf-8"><style>p{color:red}</style><!--[if gte mso 9]><xml>x</xml><![endif]--><p class="MsoNormal">Hi<o:p></o:p></p><font color="red">f</font>'
    expect(cleanPastedHtml(html)).toBe('<p>Hi</p>f')
  })
  it('keeps our own colour classes (copy and paste inside the editor)', () => {
    expect(cleanPastedHtml('<span class="tc-navy x">a</span><mark class="hl-gold">b</mark>')).toBe('<span class="tc-navy">a</span><mark class="hl-gold">b</mark>')
  })
  it('keeps headings and links', () => {
    expect(cleanPastedHtml('<h2 class="x" style="color:blue">T</h2><a href="https://a.org" style="color:blue">L</a>')).toBe('<h2>T</h2><a href="https://a.org">L</a>')
  })
  it('turns Word list paragraphs into real lists', () => {
    const word = (marker: string, text: string) =>
      `<p class=MsoListParagraphCxSpMiddle style='text-indent:-.25in;mso-list:l0 level1 lfo1'><![if !supportLists]><span style='font-family:Symbol'><span style='mso-list:Ignore'>${marker}<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp; </span></span></span><![endif]>${text}<o:p></o:p></p>`
    expect(cleanPastedHtml(word('·', 'One') + '\r\n' + word('·', 'Two'))).toBe('<ul><li>One</li><li>Two</li></ul>')
    expect(cleanPastedHtml(word('1.', 'First') + word('2.', 'Second'))).toBe('<ol><li>First</li><li>Second</li></ol>')
  })
})

describe('rich text extensions', () => {
  it('Text and Text + image share one module-level field whose extensions array is RICH_EXTENSIONS (a fresh array would rebuild the editor)', () => {
    const editor = buildBlocksConfig({ role: 'editor' })
    const pub = buildBlocksConfig({ role: 'public' })
    const f = editor.components.Text.fields?.text as { tiptap?: { extensions?: unknown; selector?: unknown } }
    expect(f.tiptap?.extensions).toBe(RICH_EXTENSIONS)
    expect(f.tiptap?.selector).toBe(richSelector)
    expect(pub.components.Text.fields?.text).toBe(f)
    expect(editor.components.TextImage.fields?.text).toBe(f)
    expect(RICH_EXTENSIONS.map((e) => e.name)).toEqual(['textColor', 'highlight', 'pasteCleanup', 'linkShortcut'])
  })
  it('the marks read and write brand classes only', () => {
    const el = (cls: string | null) => ({ getAttribute: (n: string) => (n === 'class' ? cls : null) })
    type Rule = { tag: string; getAttrs: (e: unknown) => unknown }
    const tc = (TextColor.config.parseHTML!.call({} as never) as unknown as Rule[])[0]
    expect(tc.tag).toBe('span')
    expect(tc.getAttrs(el('tc-navy'))).toBeNull() // null = match
    expect(tc.getAttrs(el('foo'))).toBe(false)
    const attrs = TextColor.config.addAttributes!.call({} as never) as unknown as { color: { parseHTML: (e: unknown) => unknown; renderHTML: (a: { color: string | null }) => unknown } }
    expect(attrs.color.parseHTML(el('x tc-gold'))).toBe('gold')
    expect(attrs.color.renderHTML({ color: 'gold' })).toEqual({ class: 'tc-gold' })
    const hl = (Highlight.config.parseHTML!.call({} as never) as unknown as Rule[])[0]
    expect(hl.tag).toBe('mark')
    expect(hl.getAttrs(el('hl-sky'))).toBeNull()
    expect(hl.getAttrs(el('tc-sky'))).toBe(false)
  })
})
