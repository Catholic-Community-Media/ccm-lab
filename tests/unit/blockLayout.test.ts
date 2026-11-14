import { describe, expect, it } from 'vitest'
import { emptyLayout, mapBlocks, validateLayout } from '@/lib/blocks/layout'

const text = (id: string, html = '<p>Hi</p>') => ({ type: 'Text', props: { id, text: html, width: 'normal' } })

describe('validateLayout', () => {
  it('accepts Puck data and fills in missing parts', () => {
    expect(validateLayout({ root: { props: {} }, content: [text('a')] })).toEqual({ ok: true, layout: { root: { props: {} }, content: [text('a')], zones: {} } })
    expect(validateLayout(emptyLayout())).toMatchObject({ ok: true })
  })
  it('rejects unknown block types, missing ids, duplicates and oversize layouts', () => {
    expect(validateLayout({ root: {}, content: [{ type: 'Nope', props: { id: 'x' } }] })).toMatchObject({ ok: false, error: expect.stringMatching(/Nope/) })
    expect(validateLayout({ root: {}, content: [{ type: 'Text', props: {} }] })).toMatchObject({ ok: false })
    expect(validateLayout({ root: {}, content: [text('a'), text('a')] })).toMatchObject({ ok: false, error: expect.stringMatching(/twice/) })
    expect(validateLayout({ root: {}, content: Array.from({ length: 201 }, (_, i) => text(`b${i}`)) })).toMatchObject({ ok: false, error: expect.stringMatching(/200/) })
    expect(validateLayout('nope')).toMatchObject({ ok: false })
  })
})

describe('mapBlocks', () => {
  it('maps content and zone blocks', () => {
    const l = { root: { props: {} }, content: [text('a')], zones: { 'a:col': [text('b')] } }
    const out = mapBlocks(l, (b) => ({ ...b, props: { ...b.props, seen: true } }))
    expect(out.content[0].props.seen).toBe(true)
    expect(out.zones!['a:col'][0].props.seen).toBe(true)
  })
})
