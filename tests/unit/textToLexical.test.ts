import { describe, expect, it } from 'vitest'
import { textToLexical } from '@/lib/richText/textToLexical'
import { textToLexical as viaEvents } from '@/lib/events/submission'

describe('textToLexical', () => {
  it('blank lines split paragraphs; single newlines become linebreaks', () => {
    const r = textToLexical('One\ntwo\n\nThree')
    expect(r.root.children).toHaveLength(2)
    expect(r.root.children[0].children.map((c: { type: string }) => c.type)).toEqual(['text', 'linebreak', 'text'])
  })
  it('is still exported from events/submission', () => { expect(viaEvents).toBe(textToLexical) })
})
