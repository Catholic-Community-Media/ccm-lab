import { describe, expect, it } from 'vitest'
import { parseIcs, planImport } from '@/lib/events/icsImport'
import { dayValue } from '@/lib/events/recur'

// Lines are trimmed; a leading ~ stands for the single space that starts a folded line.
const cal = (...events: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', 'X-WR-TIMEZONE:America/Chicago', ...events.flatMap((e) => ['BEGIN:VEVENT', ...e.trim().split('\n').map((l) => l.trim().replace(/^~/, ' ')), 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n')
const TODAY = '2026-11-18'
const plan = (...events: string[]) => planImport(parseIcs(cal(...events)), TODAY)

describe('parseIcs', () => {
  it('reads Chicago times, all-day dates, escapes and folded lines', () => {
    const [a, b] = parseIcs(cal(
      `DTSTART;TZID=America/Chicago:20261120T190000
       DTEND;TZID=America/Chicago:20261120T210000
       SUMMARY:Movie Night\\, "The First Hymn"
       DESCRIPTION:Free admission\\, with popcorn.\\nBring a friend; all welcome.
       LOCATION:St. Benilde\\, Metairie
       URL:https://example.org/movie`,
      `DTSTART;VALUE=DATE:20261127
       DTEND;VALUE=DATE:20261128
       SUMMARY:Remembrance in Prayer
       DESCRIPTION:A long line that the export
       ~folds onto the next one.`,
    ))
    expect(a).toMatchObject({ title: 'Movie Night, "The First Hymn"', allDay: false, startYmd: '2026-11-20', startMin: 19 * 60, endYmd: '2026-11-20', endMin: 21 * 60, location: 'St. Benilde, Metairie', url: 'https://example.org/movie' })
    expect(a.description).toBe('Free admission, with popcorn.\nBring a friend; all welcome.')
    expect(b).toMatchObject({ title: 'Remembrance in Prayer', allDay: true, startYmd: '2026-11-27', endYmd: '2026-11-27', description: 'A long line that the exportfolds onto the next one.' })
  })
})

describe('planImport', () => {
  it('a one-off timed event becomes a draft Community event in Chicago time', () => {
    const { rows } = plan(`DTSTART;TZID=America/Chicago:20261120T190000
      DTEND;TZID=America/Chicago:20261120T210000
      SUMMARY:Movie Night
      DESCRIPTION:Join us for the movie night. Free admission. Popcorn and drinks for sale at the door after the show.
      URL:https://example.org/movie`)
    expect(rows).toHaveLength(1)
    expect(rows[0].data).toMatchObject({
      title: 'Movie Night', kind: 'community', status: 'draft', allDay: false, repeat: 'none',
      start: '2026-11-21T01:00:00.000Z', end: '2026-11-21T03:00:00.000Z', registrationUrl: 'https://example.org/movie', location: '',
      summary: 'Join us for the movie night. Free admission.',
    })
    expect(rows[0].notes).toContain('Add a location before publishing')
  })

  it('drops exact duplicates', () => {
    const gala = `DTSTART;TZID=America/Chicago:20270122T180000
      DTEND;TZID=America/Chicago:20270122T220000
      SUMMARY:St. Agnes Gala`
    const { rows, merged } = plan(gala, gala, gala)
    expect(rows).toHaveLength(1)
    expect(merged).toEqual(['St. Agnes Gala: 3 identical entries → 1'])
  })

  it('joins consecutive all-day days into one multi-day event (end = last day, stored at midnight)', () => {
    const day = (d: string, n: string) => `DTSTART;VALUE=DATE:${d}
      DTEND;VALUE=DATE:${n}
      SUMMARY:Engaged Encounter`
    const { rows } = plan(day('20270129', '20270130'), day('20270130', '20270131'), day('20270131', '20270201'))
    expect(rows).toHaveLength(1)
    expect(rows[0].data).toMatchObject({ allDay: true, start: '2027-01-29T06:00:00.000Z', end: '2027-01-31T06:00:00.000Z', repeat: 'none' })
  })

  it('joins split weekly runs of the same event into one series, skipping the gap weeks', () => {
    const { rows } = plan(
      `DTSTART;TZID=America/Chicago:20261119T190000
       DTEND;TZID=America/Chicago:20261119T210000
       SUMMARY:Life Everlasting
       RRULE:FREQ=WEEKLY;UNTIL=20261120T060000Z;BYDAY=TH`,
      `DTSTART;TZID=America/Chicago:20261203T190000
       DTEND;TZID=America/Chicago:20261203T210000
       SUMMARY:Life Everlasting
       RRULE:FREQ=WEEKLY;UNTIL=20261211T060000Z;BYDAY=TH`,
    )
    expect(rows).toHaveLength(1)
    expect(rows[0].data).toMatchObject({ repeat: 'weekly', start: '2026-11-20T01:00:00.000Z', repeatUntil: dayValue('2026-12-10'), skipDates: [{ date: dayValue('2026-11-26') }] })
  })

  it('nth-weekday monthly repeats; with no end they run a year and say so', () => {
    const { rows } = plan(`DTSTART;TZID=America/Chicago:20261123T190000
      DTEND;TZID=America/Chicago:20261123T203000
      SUMMARY:Cenacle
      RRULE:FREQ=MONTHLY;BYDAY=MO;BYSETPOS=4`)
    expect(rows[0].data).toMatchObject({ repeat: 'monthlyWeekday', repeatUntil: dayValue('2027-11-23') })
    expect(rows[0].notes).toContain('No end date in the file: repeats for one year')
  })

  it('a repeat it can’t match keeps only the first date and says so', () => {
    const { rows } = plan(`DTSTART;TZID=America/Chicago:20261123T190000
      DTEND;TZID=America/Chicago:20261123T200000
      SUMMARY:Odd
      RRULE:FREQ=MONTHLY;BYDAY=-1MO`)
    expect(rows[0].data.repeat).toBe('none')
    expect(rows[0].notes.join(' ')).toMatch(/only the first date/)
  })

  it('same title at different times stays separate (performances)', () => {
    const show = (d: string, h: string) => `DTSTART;TZID=America/Chicago:${d}T${h}
      DTEND;TZID=America/Chicago:${d}T${String(Number(h.slice(0, 2)) + 1).padStart(2, '0')}0000
      SUMMARY:Amahl`
    expect(plan(show('20261218', '193000'), show('20261219', '193000'), show('20261220', '150000')).rows).toHaveLength(3)
  })

  it('leaves out events that are already over', () => {
    const { rows, skipped } = plan(`DTSTART;TZID=America/Chicago:20261001T190000
      DTEND;TZID=America/Chicago:20261001T200000
      SUMMARY:Old`)
    expect(rows).toEqual([])
    expect(skipped).toEqual(['Old (2026-10-01): already over'])
  })
})
