import { describe, expect, it } from 'vitest'
import { planDelete, planMove } from '@/lib/events/seriesEdit'
import { dayValue } from '@/lib/events/recur'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'

const iso = (ymd: string, min: number) => new Date(chicagoWallToUtc(ymd, min)).toISOString()
const series = {
  id: 7, title: 'Rosary', slug: 'rosary', kind: 'community', status: 'published', allDay: false,
  start: iso('2026-12-04', 1140), end: iso('2026-12-04', 1200), repeat: 'weekly', repeatUntil: dayValue('2027-01-29'),
  skipDates: [{ date: dayValue('2027-01-01') }], location: 'St. Mary', updatedAt: 'u1',
  submitter: { email: 'x@y.z' }, annual: false,
} as never
const single = { ...(series as object), repeat: 'none', repeatUntil: null, skipDates: [] } as never

describe('planMove', () => {
  it('single event: just new times', () => {
    expect(planMove({ event: single, occurrenceDate: '2026-12-04', start: iso('2026-12-05', 600), end: iso('2026-12-05', 660), allDay: false, mode: 'this' }))
      .toEqual({ update: { id: 7, data: { start: iso('2026-12-05', 600), end: iso('2026-12-05', 660), allDay: false } } })
  })
  it('this event: skip the date on the series and create a detached copy without private fields', () => {
    const ops = planMove({ event: series, occurrenceDate: '2026-12-11', start: iso('2026-12-12', 600), end: iso('2026-12-12', 660), allDay: false, mode: 'this' })
    expect(ops.update).toEqual({ id: 7, data: { skipDates: [{ date: dayValue('2027-01-01') }, { date: dayValue('2026-12-11') }] } })
    expect(ops.create).toMatchObject({ title: 'Rosary', repeat: 'none', repeatUntil: null, skipDates: [], detachedFrom: 7, start: iso('2026-12-12', 600), end: iso('2026-12-12', 660), location: 'St. Mary' })
    expect(ops.create).not.toHaveProperty('slug')
    expect(ops.create).not.toHaveProperty('submitter')
  })
  it('this and following: end the old series the day before, new series keeps the rest (shifted)', () => {
    const ops = planMove({ event: series, occurrenceDate: '2026-12-18', start: iso('2026-12-19', 1140), end: iso('2026-12-19', 1200), allDay: false, mode: 'following' })
    expect(ops.update).toEqual({ id: 7, data: { repeatUntil: dayValue('2026-12-17'), skipDates: [] } })
    expect(ops.create).toMatchObject({ repeat: 'weekly', start: iso('2026-12-19', 1140), repeatUntil: dayValue('2027-01-30'), skipDates: [{ date: dayValue('2027-01-02') }], detachedFrom: 7 })
  })
  it('this and following on the first date = all events', () => {
    const a = planMove({ event: series, occurrenceDate: '2026-12-04', start: iso('2026-12-04', 1200), end: iso('2026-12-04', 1260), allDay: false, mode: 'following' })
    expect(a.create).toBeUndefined()
    expect(a.update?.data).toMatchObject({ start: iso('2026-12-04', 1200), end: iso('2026-12-04', 1260) })
  })
  it('all events: shift the series by the same days and set the new local time', () => {
    const ops = planMove({ event: series, occurrenceDate: '2026-12-18', start: iso('2026-12-19', 600), end: iso('2026-12-19', 690), allDay: false, mode: 'all' })
    expect(ops).toEqual({ update: { id: 7, data: {
      start: iso('2026-12-05', 600), end: iso('2026-12-05', 690), allDay: false,
      repeatUntil: dayValue('2027-01-30'), skipDates: [{ date: dayValue('2027-01-02') }],
    } } })
  })
})

describe('planDelete', () => {
  it('single or all → delete', () => {
    expect(planDelete({ event: single, occurrenceDate: '2026-12-04', mode: 'this' })).toEqual({ delete: 7 })
    expect(planDelete({ event: series, occurrenceDate: '2026-12-11', mode: 'all' })).toEqual({ delete: 7 })
  })
  it('this → skip date; following → end series (or delete when first)', () => {
    expect(planDelete({ event: series, occurrenceDate: '2026-12-11', mode: 'this' })).toEqual({ update: { id: 7, data: { skipDates: [{ date: dayValue('2027-01-01') }, { date: dayValue('2026-12-11') }] } } })
    expect(planDelete({ event: series, occurrenceDate: '2026-12-18', mode: 'following' })).toEqual({ update: { id: 7, data: { repeatUntil: dayValue('2026-12-17'), skipDates: [] } } })
    expect(planDelete({ event: series, occurrenceDate: '2026-12-04', mode: 'following' })).toEqual({ delete: 7 })
  })
})
