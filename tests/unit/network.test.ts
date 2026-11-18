import { describe, expect, it } from 'vitest'
import { attributionLine, isEwtnNetwork, isEwtnShow } from '@/lib/shows/network'

const n = (o: object) => ({ producedBy: 'ewtn' as const, ...o })
const o = (network?: object) => ({ producedBy: 'other' as const, network: network as never })
const ewtn = { name: 'EWTN', slug: 'ewtn', attributionName: 'EWTN Global Catholic Radio' }

describe('network helpers', () => {
  it('isEwtnShow: produced by EWTN', () => {
    expect(isEwtnShow(n({}))).toBe(true)
    expect(isEwtnShow(o({ name: 'Ave Maria Radio', slug: 'ave-maria-radio' }))).toBe(false)
    expect(isEwtnShow({ producedBy: 'ccm' })).toBe(false)
    expect(isEwtnNetwork(7)).toBe(false)
  })
  it('EWTN attribution is exact, with or without the network', () => {
    expect(attributionLine(n({}))).toBe('An EWTN Global Catholic Radio program')
    expect(attributionLine(n({ network: ewtn }))).toBe('An EWTN Global Catholic Radio program')
    expect(attributionLine(n({ network: { name: 'EWTN', slug: 'ewtn' } }))).toBe('An EWTN Global Catholic Radio program')
  })
  it('other networks: attributionName wins, a/an by vowel', () => {
    expect(attributionLine(o({ name: 'Ave Maria Radio', slug: 'a' }))).toBe('An Ave Maria Radio program')
    expect(attributionLine(o({ name: 'Relevant Radio', slug: 'r' }))).toBe('A Relevant Radio program')
    expect(attributionLine(o({ name: 'IHR', slug: 'i', attributionName: 'Immaculate Heart Radio' }))).toBe('An Immaculate Heart Radio program')
  })
  it('local shows have none', () => {
    expect(attributionLine({ producedBy: 'ccm', network: { name: 'X', slug: 'x' } })).toBeUndefined()
  })
})
