import { describe, expect, it } from 'vitest'
import { richHtml } from '@/lib/richText/toHtml'
import { lexicalHasText } from '@/lib/richText/hasText'
import { textToLexical } from '@/lib/richText/textToLexical'

describe('rich text helpers', () => {
  it('richHtml renders paragraphs and line breaks, empty → ""', () => {
    expect(richHtml(textToLexical('A\nB'))).toBe('<p>A<br />B</p>')
    expect(richHtml(textToLexical('   '))).toBe('')
    expect(richHtml(null)).toBe('')
  })
  it('lexicalHasText finds text anywhere, ignores whitespace-only', () => {
    expect(lexicalHasText(textToLexical('Closed Friday'))).toBe(true)
    expect(lexicalHasText(textToLexical(' \n '))).toBe(false)
    expect(lexicalHasText({ root: { children: [{ type: 'paragraph', children: [{ type: 'link', children: [{ type: 'text', text: 'x' }] }] }] } })).toBe(true)
    expect(lexicalHasText(undefined)).toBe(false)
  })
})
