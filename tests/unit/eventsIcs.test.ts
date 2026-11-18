import { describe, expect, it } from 'vitest'
import { eventsToIcs } from '@/lib/events/ics'
import { toPublicEvent } from '@/lib/events/publicEvent'
import { dayValue } from '@/lib/events/recur'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'

const iso = (ymd: string, min: number) => new Date(chicagoWallToUtc(ymd, min)).toISOString()
const pub = (o: Record<string, unknown>) => toPublicEvent({ id: 1, title: 'Rosary, Mass; and more', slug: 'rosary', kind: 'community', status: 'published', allDay: false,
  start: iso('2026-12-04', 1140), end: iso('2026-12-04', 1200), repeat: 'none', location: 'St. Mary', city: 'New Roads', state: 'LA', summary: 'Line one\nline two', ...o } as never, '')
const opts = { name: 'CCM events', siteUrl: 'http://lab', now: Date.parse('2026-11-18T15:00:00Z') }

describe('eventsToIcs', () => {
  it('single timed event with TZID, escaping and CRLF', () => {
    const ics = eventsToIcs([pub({})], opts)
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(ics).toContain('X-WR-CALNAME:CCM events')
    expect(ics).toContain('BEGIN:VTIMEZONE\r\nTZID:America/Chicago')
    expect(ics).toContain('UID:event-1@catholiccommunityradio.org')
    expect(ics).toContain('DTSTART;TZID=America/Chicago:20261204T190000')
    expect(ics).toContain('DTEND;TZID=America/Chicago:20261204T200000')
    expect(ics).toContain('SUMMARY:Rosary\\, Mass\\; and more')
    expect(ics).toContain('LOCATION:St. Mary\\, New Roads\\, LA')
    expect(ics).toContain('URL:http://lab/events/rosary')
    expect(ics).toContain('DTSTAMP:20261118T150000Z')
    expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true)
  })
  it('weekly series: RRULE with UTC UNTIL and EXDATE in local time', () => {
    const ics = eventsToIcs([pub({ repeat: 'weekly', repeatUntil: dayValue('2027-01-29'), skipDates: [{ date: dayValue('2027-01-01') }] })], opts)
    expect(ics).toContain('RRULE:FREQ=WEEKLY;UNTIL=20270130T055959Z')
    expect(ics).toContain('EXDATE;TZID=America/Chicago:20270101T190000')
  })
  it('first Friday and same date rules', () => {
    expect(eventsToIcs([pub({ repeat: 'monthlyWeekday', repeatUntil: dayValue('2027-06-30') })], opts)).toContain('RRULE:FREQ=MONTHLY;BYDAY=1FR;UNTIL=')
    expect(eventsToIcs([pub({ repeat: 'monthlyDate', repeatUntil: dayValue('2027-06-30') })], opts)).toContain('RRULE:FREQ=MONTHLY;BYMONTHDAY=4;UNTIL=')
  })
  it('all-day uses VALUE=DATE with exclusive end', () => {
    const ics = eventsToIcs([pub({ allDay: true, start: iso('2026-12-04', 0), end: iso('2026-12-05', 0) })], opts)
    expect(ics).toContain('DTSTART;VALUE=DATE:20261204')
    expect(ics).toContain('DTEND;VALUE=DATE:20261206')
  })
})
