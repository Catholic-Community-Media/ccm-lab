import { describe, expect, it } from 'vitest'
import { lexicalToLayout } from '@/lib/blocks/fromLexical'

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
