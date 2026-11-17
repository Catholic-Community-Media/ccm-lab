import { describe, expect, it } from 'vitest'
import { adminBlocksChanged } from '@/lib/blocks/adminGuard'

const L = (...content: { type: string; props: Record<string, unknown> & { id: string } }[]) => ({ root: { props: {} }, content })
const embed = (id: string, html = '<b>x</b>') => ({ type: 'Embed', props: { id, html } })
const text = (id: string) => ({ type: 'Text', props: { id, text: '<p>a</p>' } })

describe('adminBlocksChanged', () => {
  it('is false when Embed blocks are untouched (other blocks may change and move)', () => {
    expect(adminBlocksChanged(L(text('t2'), embed('e')), L(embed('e'), text('t')))).toBe(false)
    expect(adminBlocksChanged(L(text('t')), L(text('t')))).toBe(false)
  })
  it('is true when an Embed block is added, edited or removed', () => {
    expect(adminBlocksChanged(L(embed('e')), L())).toBe(true)
    expect(adminBlocksChanged(L(embed('e', '<i>y</i>')), L(embed('e')))).toBe(true)
    expect(adminBlocksChanged(L(), L(embed('e')))).toBe(true)
    expect(adminBlocksChanged(L(embed('e')), null)).toBe(true)
  })
})
