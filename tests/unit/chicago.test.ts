import { describe, expect, it } from 'vitest'
import { TIME_OPTIONS, addDays, chicagoParts, chicagoWallToUtc, formatChicagoTime, hhmmToMinutes, weekdayOf, ymdOf } from '@/lib/schedule/chicago'

const at = (iso: string) => Date.parse(iso)

describe('chicagoWallToUtc', () => {
  it('CST (UTC−6) and CDT (UTC−5)', () => {
    expect(chicagoWallToUtc('2026-11-09', 7 * 60)).toBe(at('2026-11-09T13:00:00Z'))
    expect(chicagoWallToUtc('2026-07-01', 7 * 60)).toBe(at('2026-07-01T12:00:00Z'))
  })
  it('DST boundaries: 7 AM on the change days', () => {
    expect(chicagoWallToUtc('2026-03-07', 420)).toBe(at('2026-03-07T13:00:00Z'))
    expect(chicagoWallToUtc('2026-03-08', 420)).toBe(at('2026-03-08T12:00:00Z'))
    expect(chicagoWallToUtc('2026-10-31', 420)).toBe(at('2026-10-31T12:00:00Z'))
    expect(chicagoWallToUtc('2026-11-01', 420)).toBe(at('2026-11-01T13:00:00Z'))
  })
  it('1440 minutes = next midnight', () => expect(chicagoWallToUtc('2026-11-09', 1440)).toBe(at('2026-11-10T06:00:00Z')))
  it('the nonexistent 2:30 AM on spring-forward lands within an hour of it', () => {
    const t = chicagoWallToUtc('2026-03-08', 150)
    expect(Math.abs(t - at('2026-03-08T08:00:00Z'))).toBeLessThanOrEqual(3600_000)
  })
})

describe('chicagoParts', () => {
  it('03:00Z Sunday is Saturday 9 PM in Chicago', () =>
    expect(chicagoParts(at('2026-11-08T03:00:00Z'))).toEqual({ ymd: '2026-11-07', weekday: 6, minutes: 21 * 60 }))
})

describe('small helpers', () => {
  it('addDays crosses months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('weekdayOf', () => expect(weekdayOf('2026-11-09')).toBe(1))
  it('ymdOf takes the date part of a Payload date', () => expect(ymdOf('2026-11-14T12:00:00.000Z')).toBe('2026-11-14'))
  it('hhmmToMinutes', () => expect([hhmmToMinutes('07:15'), hhmmToMinutes('24:00')]).toEqual([435, 1440]))
  it('formatChicagoTime', () => expect(formatChicagoTime(at('2026-11-09T14:00:00Z'))).toBe('8:00 AM'))
  it('TIME_OPTIONS: 97 quarter hours incl. midnight end', () => {
    expect(TIME_OPTIONS).toHaveLength(97)
    expect(TIME_OPTIONS[28]).toEqual({ label: '7:00 AM', value: '07:00' })
    expect(TIME_OPTIONS.at(-1)).toEqual({ label: '12:00 AM (midnight)', value: '24:00' })
  })
})
