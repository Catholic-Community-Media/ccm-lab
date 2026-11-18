import { describe, expect, it } from 'vitest'
import { formatWhen, googleAddUrl, monthBounds, webcalUrl } from '@/app/(frontend)/events/format'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'

const iso = (ymd: string, min: number) => new Date(chicagoWallToUtc(ymd, min)).toISOString()
describe('formatWhen', () => {
  it('timed, multi-day and all-day', () => {
    expect(formatWhen({ start: iso('2026-12-04', 1140), end: iso('2026-12-04', 1260), allDay: false })).toBe('Fri, Dec 4, 2026 · 7:00 PM – 9:00 PM')
    expect(formatWhen({ start: iso('2026-12-04', 1140), end: iso('2026-12-06', 720), allDay: false })).toBe('Fri, Dec 4, 7:00 PM – Sun, Dec 6, 2026, 12:00 PM')
    expect(formatWhen({ start: iso('2026-12-04', 0), end: iso('2026-12-05', 0), allDay: true })).toBe('Fri, Dec 4, 2026 · All day')
    expect(formatWhen({ start: iso('2026-12-04', 0), end: iso('2026-12-07', 0), allDay: true })).toBe('Fri, Dec 4 – Sun, Dec 6, 2026')
  })
})
describe('monthBounds', () => {
  it('defaults to this month; clamps bad input', () => {
    expect(monthBounds(null, '2026-11-18')).toEqual({ ym: '2026-11', from: '2026-11-01', to: '2026-12-01', prev: '2026-10', next: '2026-12', label: 'November 2026' })
    expect(monthBounds('2027-01', '2026-11-18')).toMatchObject({ from: '2027-01-01', to: '2027-02-01', prev: '2026-12' })
    expect(monthBounds('nonsense', '2026-11-18').ym).toBe('2026-11')
  })
})
describe('sync links', () => {
  it('webcal and Google add-by-URL', () => {
    expect(webcalUrl('https://ccm.org', null)).toBe('webcal://ccm.org/events.ics')
    expect(webcalUrl('http://moonunitalpha.local:4177', 'ccm')).toBe('webcal://moonunitalpha.local:4177/events.ics?kind=ccm')
    expect(googleAddUrl('https://ccm.org', 'community')).toBe('https://calendar.google.com/calendar/r?cid=' + encodeURIComponent('webcal://ccm.org/events.ics?kind=community'))
  })
})
