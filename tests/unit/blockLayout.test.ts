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
  it('rejects rich text that is not a string (Puck would render it as raw HTML)', () => {
    const bad = (text: unknown) => ({ root: {}, content: [{ type: 'Text', props: { id: 'a', text, width: 'normal' } }] })
    expect(validateLayout(bad(['<img src=x onerror=alert(1)>']))).toMatchObject({ ok: false, error: expect.stringMatching(/text/i) })
    expect(validateLayout(bad({ html: '<img src=x onerror=alert(1)>' }))).toMatchObject({ ok: false })
    expect(validateLayout(bad(42))).toMatchObject({ ok: false })
    expect(validateLayout(bad(null))).toMatchObject({ ok: false })
    expect(validateLayout({ root: {}, content: [], zones: { 'x:col': [bad(['x']).content[0]] } })).toMatchObject({ ok: false })
    // Missing rich text is fine (Puck fills the default); a string is fine.
    expect(validateLayout({ root: {}, content: [{ type: 'Text', props: { id: 'a' } }] })).toMatchObject({ ok: true })
    expect(validateLayout(bad('<p>ok</p>'))).toMatchObject({ ok: true })
    // Text + image's text is rich text too.
    expect(validateLayout({ root: {}, content: [{ type: 'TextImage', props: { id: 'a', text: ['<img src=x onerror=alert(1)>'] } }] })).toMatchObject({ ok: false, error: expect.stringMatching(/TextImage/) })
    expect(validateLayout({ root: {}, content: [{ type: 'TextImage', props: { id: 'a', text: '<p>ok</p>', image: null } }] })).toMatchObject({ ok: true })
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

describe('Form pick', () => {
  const mk = (form: unknown) => ({ root: {}, content: [{ type: 'Form', props: { id: 'f', form, heading: '' } }] })
  it('accepts null or { id, title }', () => {
    expect(validateLayout(mk(null))).toMatchObject({ ok: true })
    expect(validateLayout(mk({ id: 3, title: 'Contact' }))).toMatchObject({ ok: true })
  })
  it('rejects a malformed pick', () => {
    expect(validateLayout(mk({ id: '3', title: 'Contact' }))).toMatchObject({ ok: false, error: expect.stringMatching(/Form/) })
  })
})
