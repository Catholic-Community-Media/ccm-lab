import { describe, expect, it } from 'vitest'
import { dayValue, expand, localShape, occurrenceDates, toStored } from '@/lib/events/recur'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'
import { uniqueSlug } from '@/lib/events/slug'

const iso = (ymd: string, min: number) => new Date(chicagoWallToUtc(ymd, min)).toISOString()
const base = { id: 1, allDay: false, repeat: 'none' as const, repeatUntil: null, skipDates: [] }
const ev = (o: Record<string, unknown>) => ({ ...base, start: iso('2026-12-04', 19 * 60), end: iso('2026-12-04', 21 * 60), ...o }) as never

describe('localShape', () => {
  it('reads Chicago wall time, span and all-day', () => {
    expect(localShape(ev({}))).toEqual({ date: '2026-12-04', startMin: 1140, span: 0, endMin: 1260 })
    expect(localShape(ev({ allDay: true, start: iso('2026-12-04', 0), end: iso('2026-12-06', 0) }))).toEqual({ date: '2026-12-04', startMin: 0, span: 2, endMin: 0 })
    expect(localShape(ev({ end: iso('2026-12-05', 60) }))).toMatchObject({ span: 1, endMin: 60 })
  })
})

describe('occurrenceDates', () => {
  it('single event: its date when in range', () => {
    expect(occurrenceDates(ev({}), '2026-12-01', '2026-12-31')).toEqual(['2026-12-04'])
    expect(occurrenceDates(ev({}), '2026-12-05', '2026-12-31')).toEqual([])
  })
  it('weekly until repeatUntil, minus skipDates', () => {
    const e = ev({ repeat: 'weekly', repeatUntil: dayValue('2026-12-25'), skipDates: [{ date: dayValue('2026-12-11') }] })
    expect(occurrenceDates(e, '2026-11-01', '2027-01-31')).toEqual(['2026-12-04', '2026-12-18', '2026-12-25'])
  })
  it('first Friday each month (monthlyWeekday)', () => {
    const e = ev({ repeat: 'monthlyWeekday', repeatUntil: dayValue('2027-03-31') })
    expect(occurrenceDates(e, '2026-12-01', '2027-03-31')).toEqual(['2026-12-04', '2027-01-01', '2027-02-05', '2027-03-05'])
  })
  it('a 5th weekday that does not exist is skipped', () => {
    const e = ev({ start: iso('2026-10-30', 600), end: iso('2026-10-30', 660), repeat: 'monthlyWeekday', repeatUntil: dayValue('2027-01-31') })
    // 5th Friday: Oct 30 2026, (Nov has none), (Dec has none), Jan 29 2027
    expect(occurrenceDates(e, '2026-10-01', '2027-01-31')).toEqual(['2026-10-30', '2027-01-29'])
  })
  it('monthlyDate skips months without that day', () => {
    const e = ev({ start: iso('2027-01-31', 600), end: iso('2027-01-31', 660), repeat: 'monthlyDate', repeatUntil: dayValue('2027-05-31') })
    expect(occurrenceDates(e, '2027-01-01', '2027-05-31')).toEqual(['2027-01-31', '2027-03-31', '2027-05-31'])
  })
})

describe('expand', () => {
  it('keeps the same local time across DST (Mar 8 2026)', () => {
    const e = ev({ start: iso('2026-03-01', 19 * 60), end: iso('2026-03-01', 20 * 60), repeat: 'weekly', repeatUntil: dayValue('2026-03-15') })
    const occ = expand(e, Date.parse('2026-02-28T00:00:00Z'), Date.parse('2026-03-20T00:00:00Z'))
    expect(occ.map((o) => o.start)).toEqual([iso('2026-03-01', 1140), iso('2026-03-08', 1140), iso('2026-03-15', 1140)])
    expect(occ[1]).toEqual({ eventId: 1, occurrenceDate: '2026-03-08', start: iso('2026-03-08', 1140), end: iso('2026-03-08', 1200), allDay: false })
  })
  it('all-day end is exclusive midnight after the last day; overlapping multi-day events are included', () => {
    const e = ev({ allDay: true, start: iso('2026-12-04', 0), end: iso('2026-12-06', 0) })
    const occ = expand(e, chicagoWallToUtc('2026-12-05', 0), chicagoWallToUtc('2026-12-06', 0))
    expect(occ).toEqual([{ eventId: 1, occurrenceDate: '2026-12-04', start: iso('2026-12-04', 0), end: iso('2026-12-07', 0), allDay: true }])
  })
  it('excludes occurrences outside the window', () => {
    expect(expand(ev({}), chicagoWallToUtc('2026-12-04', 21 * 60), chicagoWallToUtc('2026-12-05', 0))).toEqual([])
  })
})

describe('toStored', () => {
  it('turns an exclusive all-day end into the last day', () => {
    expect(toStored({ start: iso('2026-12-04', 0), end: iso('2026-12-07', 0), allDay: true })).toEqual({ start: iso('2026-12-04', 0), end: iso('2026-12-06', 0) })
    expect(toStored({ start: iso('2026-12-04', 0), end: iso('2026-12-05', 0), allDay: true })).toEqual({ start: iso('2026-12-04', 0), end: iso('2026-12-04', 0) })
  })
  it('timed events pass through', () => {
    const t = { start: iso('2026-12-04', 600), end: iso('2026-12-04', 660), allDay: false }
    expect(toStored(t)).toEqual({ start: t.start, end: t.end })
  })
})

describe('uniqueSlug', () => {
  it('slugifies, avoids reserved and taken slugs', () => {
    const taken = new Set(['advent-retreat', 'advent-retreat-2'])
    expect(uniqueSlug('Advent Retreat!', (s) => taken.has(s))).toBe('advent-retreat-3')
    expect(uniqueSlug('Submit', () => false)).toBe('submit-2')
    expect(uniqueSlug('Print', () => false)).toBe('print-2')
    expect(uniqueSlug('¡¡!!', () => false)).toBe('event')
  })
})
