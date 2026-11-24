import { describe, expect, it } from 'vitest'
import { findOnAir } from '@/lib/schedule/onAir'

const t = (iso: string) => Date.parse(iso)
const items = [
  { start: t('2026-11-24T12:00:00Z'), end: t('2026-11-24T13:00:00Z') },
  { start: t('2026-11-24T13:00:00Z'), end: t('2026-11-24T14:30:00Z') },
  { start: t('2026-11-24T15:00:00Z'), end: t('2026-11-25T06:00:00Z') }, // runs past midnight Chicago
]

describe('findOnAir', () => {
  it('finds the segment airing now (start inclusive, end exclusive)', () => {
    expect(findOnAir(items, t('2026-11-24T12:30:00Z'))).toBe(0)
    expect(findOnAir(items, t('2026-11-24T13:00:00Z'))).toBe(1)
  })
  it('returns -1 in a gap, before the first and after the last', () => {
    expect(findOnAir(items, t('2026-11-24T14:45:00Z'))).toBe(-1)
    expect(findOnAir(items, t('2026-11-24T11:00:00Z'))).toBe(-1)
    expect(findOnAir(items, t('2026-11-25T07:00:00Z'))).toBe(-1)
  })
  it('handles a segment that crosses midnight', () => {
    expect(findOnAir(items, t('2026-11-25T05:59:00Z'))).toBe(2)
  })
  it('ignores items with unparseable times', () => {
    expect(findOnAir([{ start: NaN, end: NaN }, items[0]], t('2026-11-24T12:10:00Z'))).toBe(1)
  })
})
