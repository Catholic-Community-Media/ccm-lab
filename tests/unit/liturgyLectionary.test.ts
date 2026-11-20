import { describe, expect, it } from 'vitest'
import { toEntry } from '@/lib/liturgy/exportTransform'
import { setsFor } from '@/lib/liturgy/lectionary'

const sunday = { date: '2026-11-22', celebration: { id: 'our_lord_jesus_christ_king_of_the_universe' }, savedChoice: null,
  readings: { lectionary: '160', citations: ['Ez 34:11-12, 15-17', 'Ps 23:1-2a, 2b-3, 5, 6', '1 Cor 15:20-26, 28', 'Mt 25:31-46'], roles: ['first', 'psalm', 'second', 'gospel'] } }
const christmas = { date: '2026-12-25', celebration: { id: 'nativity_of_the_lord' }, savedChoice: null,
  readings: { lectionary: '16', label: 'Mass during the Day', citations: ['Is 52:7-10', 'Jn 1:1-18'], roles: ['first', 'gospel'],
    alternatives: [{ lectionary: '13', label: 'Vigil Mass', citations: ['Is 62:1-5'], roles: ['first'] }, { lectionary: '999', optional: true, citations: ['Lk 1:1'] }] } }

describe('Ordo export transform', () => {
  it('keeps number + citations + roles; drops optional sets', () => {
    expect(toEntry(sunday)).toEqual({ lectionary: '160', sets: [{ citations: sunday.readings.citations, roles: sunday.readings.roles }] })
    expect(toEntry(christmas)!.sets.map((s) => s.label)).toEqual(['Mass during the Day', 'Vigil Mass'])
  })
  it('skips local propers, saved parish choices and days without citations', () => {
    expect(toEntry({ ...sunday, celebration: { id: 'local_dedication_of_st_joseph_cathedral' } })).toBeNull()
    expect(toEntry({ ...sunday, savedChoice: 'x' })).toBeNull()
    expect(toEntry({ ...sunday, readings: null })).toBeNull()
    expect(toEntry({ ...sunday, readings: { lectionary: '1', citations: [] } })).toBeNull()
  })
})

describe('setsFor', () => {
  it('labels lines by role; unlabeled sets get null', () => {
    expect(setsFor(toEntry(sunday)!)).toEqual([{ label: null, lines: [
      { label: 'Reading 1', citation: 'Ez 34:11-12, 15-17' }, { label: 'Psalm', citation: 'Ps 23:1-2a, 2b-3, 5, 6' },
      { label: 'Reading 2', citation: '1 Cor 15:20-26, 28' }, { label: 'Gospel', citation: 'Mt 25:31-46' }] }])
  })
  it('no entry → no readings', () => expect(setsFor(undefined)).toEqual([]))
})

import { readingsFor } from '@/lib/liturgy/lectionary'
describe('committed export', () => {
  it('has Christ the King 2026 and nothing before November 2026', () => {
    expect(readingsFor('2026-11-22')[0].lines.at(-1)).toEqual({ label: 'Gospel', citation: 'Mt 25:31-46' })
    expect(readingsFor('2026-10-01')).toEqual([])
  })
})
