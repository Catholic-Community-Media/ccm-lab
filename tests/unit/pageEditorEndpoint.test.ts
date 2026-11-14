import { describe, expect, it } from 'vitest'
import { planEditorSave } from '@/endpoints/pageEditor'

const layout = { root: { props: {} }, content: [{ type: 'Text', props: { id: 'a', text: '<p>x</p>' } }] }

describe('planEditorSave', () => {
  it('accepts a page or the footer top with a layout, a base and a publish flag', () => {
    expect(planEditorSave({ target: { kind: 'page', id: 3 }, layout, base: 'v1', publish: true })).toMatchObject({ ok: true, target: { kind: 'page', id: 3 }, publish: true })
    expect(planEditorSave({ target: { kind: 'footerTop' }, layout, base: 'new', publish: false })).toMatchObject({ ok: true, target: { kind: 'footerTop' } })
  })
  it('rejects a missing target, a bad layout or a missing base', () => {
    expect(planEditorSave({ layout, base: 'v1', publish: true })).toMatchObject({ ok: false })
    expect(planEditorSave({ target: { kind: 'page', id: 3 }, layout: { content: 'x' }, base: 'v1', publish: true })).toMatchObject({ ok: false })
    expect(planEditorSave({ target: { kind: 'page', id: 3 }, layout, publish: true })).toMatchObject({ ok: false, error: expect.stringMatching(/reload/i) })
  })
})
