import { describe, expect, it } from 'vitest'
import { PRODUCED_BY_OPTIONS, producedByFrom, programTypeOf } from '@/lib/shows/producedBy'
import { attributionLine, isEwtnShow } from '@/lib/shows/network'
import { showType } from '@/lib/schedule/programType'

describe('producedBy', () => {
  it('lists CCM, EWTN, Another provider — all three, EWTN explicit', () =>
    expect(PRODUCED_BY_OPTIONS).toEqual([{ label: 'CCM', value: 'ccm' }, { label: 'EWTN', value: 'ewtn' }, { label: 'Another provider', value: 'other' }]))
  it('maps the old kind/network: local → ccm; national + none/EWTN → ewtn; national + other network → other', () => {
    expect(producedByFrom('local', null)).toBe('ccm')
    expect(producedByFrom('national', null)).toBe('ewtn')
    expect(producedByFrom('national', 'ewtn')).toBe('ewtn')
    expect(producedByFrom('national', 'ave-maria-radio')).toBe('other')
    expect(producedByFrom(undefined, undefined)).toBe('ccm')
  })
  it('program types for the guide', () => {
    expect(programTypeOf('ccm')).toBe('local')
    expect(programTypeOf('other')).toBe('partner')
    expect(programTypeOf('ewtn')).toBe('ewtn')
    expect(programTypeOf(null)).toBe('local')
    expect(showType({ slug: 'x', name: 'X', aliases: [], visible: true, producedBy: 'other' })).toBe('partner')
    expect(showType(undefined)).toBe('local')
  })
  it('attribution and EWTN checks read producedBy', () => {
    expect(isEwtnShow({ producedBy: 'ewtn' })).toBe(true)
    expect(isEwtnShow({ producedBy: 'other' })).toBe(false)
    expect(attributionLine({ producedBy: 'ccm' })).toBeUndefined()
    expect(attributionLine({ producedBy: 'ewtn' })).toBe('An EWTN Global Catholic Radio program')
    expect(attributionLine({ producedBy: 'other', network: { name: 'Ave Maria Radio', slug: 'ave-maria-radio' } as never })).toBe('An Ave Maria Radio program')
  })
})
