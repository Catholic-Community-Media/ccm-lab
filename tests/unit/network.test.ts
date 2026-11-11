import { describe, expect, it } from 'vitest'
import { attributionLine, networkLabel } from '@/lib/shows/network'

const n = (o: object) => ({ kind: 'national' as const, ...o })

describe('network helpers', () => {
  it('EWTN (explicit or missing)', () => {
    expect(networkLabel(n({}))).toBe('EWTN Global Catholic Radio')
    expect(attributionLine(n({ network: 'ewtn' }))).toBe('An EWTN Global Catholic Radio program')
    expect(attributionLine(n({}))).toBe('An EWTN Global Catholic Radio program')
  })
  it('Ave Maria', () => {
    expect(networkLabel(n({ network: 'ave-maria' }))).toBe('Ave Maria Radio')
    expect(attributionLine(n({ network: 'ave-maria' }))).toBe('An Ave Maria Radio program')
  })
  it('other uses the name, a/an by vowel, undefined if blank', () => {
    expect(attributionLine(n({ network: 'other', networkName: 'Relevant Radio' }))).toBe('A Relevant Radio program')
    expect(attributionLine(n({ network: 'other', networkName: 'Immaculate Heart Radio' }))).toBe('An Immaculate Heart Radio program')
    expect(networkLabel(n({ network: 'other', networkName: '  ' }))).toBeUndefined()
    expect(attributionLine(n({ network: 'other' }))).toBeUndefined()
  })
  it('local shows have none', () => {
    expect(networkLabel({ kind: 'local', network: 'ave-maria' })).toBeUndefined()
    expect(attributionLine({ kind: 'local' })).toBeUndefined()
  })
})
