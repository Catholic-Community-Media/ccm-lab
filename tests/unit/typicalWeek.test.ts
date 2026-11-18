import { describe, expect, it } from 'vitest'
import { chicagoWallToUtc, wallTimeLabel } from '@/lib/schedule/chicago'
import { longDateLabel, mondayOf, pickTypicalWeek, specialsThisWeek, typicalWeekSegments, weekRangeLabel } from '@/lib/schedule/typicalWeek'
import type { EwtnEntry, LocalSlot, OneOff, ScheduleInputs } from '@/lib/schedule/types'

// November 2026 is CST all month (DST ended Nov 1): 00:00 CT = 06:00Z.
const hourly = (fromIso: string, hours: number): EwtnEntry[] =>
  Array.from({ length: hours }, (_, i) => ({
    start: new Date(Date.parse(fromIso) + i * 3600_000).toISOString(),
    end: new Date(Date.parse(fromIso) + (i + 1) * 3600_000).toISOString(),
    title: `EWTN ${i}`,
  }))
const wakeUp: LocalSlot = { id: 's1', title: 'Wake Up!', showSlug: 'wake-up', days: [1, 2, 3, 4, 5], start: '07:00', end: '08:00', market: 'both', live: true, video: true, pledgeSegment: false, encore: false }
const oneOff = (p: Partial<OneOff>): OneOff => ({ id: 'o', airs: 'program', date: '2026-11-19', start: '10:00', end: '11:00', market: 'both', title: 'Special', live: false, video: false, pledgeSegment: false, ...p })
const inputs = (p: Partial<ScheduleInputs>): ScheduleInputs => ({
  ewtn: [], slots: [wakeUp], overrides: [], shows: [{ slug: 'wake-up', name: 'Wake Up!', aliases: [], visible: true, producedBy: 'ccm' }], ...p,
})

describe('labels', () => {
  it('wall-clock time, lower-case like the printed guide', () => {
    expect([0, 30, 600, 720, 750, 1410].map(wallTimeLabel)).toEqual(['12:00 am', '12:30 am', '10:00 am', '12:00 pm', '12:30 pm', '11:30 pm'])
  })
  it('week range and printed date', () => {
    expect(weekRangeLabel('2026-11-16')).toBe('Nov 16–22')
    expect(weekRangeLabel('2026-11-30')).toBe('Nov 30 – Dec 6')
    expect(longDateLabel('2026-11-16')).toBe('November 16, 2026')
  })
  it('Monday of the Mon–Sun week', () => {
    expect(mondayOf('2026-11-16')).toBe('2026-11-16')
    expect(mondayOf('2026-11-21')).toBe('2026-11-16')
    expect(mondayOf('2026-11-22')).toBe('2026-11-16')
  })
})

describe('pickTypicalWeek', () => {
  it('takes the latest Mon–Sun week the EWTN import fully covers', () => {
    expect(pickTypicalWeek(hourly('2026-11-08T06:00:00Z', 14 * 24), '2026-11-18')).toBe('2026-11-09') // ends Sun 22 00:00: week of 16th incomplete
    expect(pickTypicalWeek(hourly('2026-11-08T06:00:00Z', 15 * 24), '2026-11-18')).toBe('2026-11-16') // ends Mon 23 00:00
  })
  it('with no full week, takes the week with the most real data (ties: the later week)', () => {
    expect(pickTypicalWeek(hourly('2026-11-13T06:00:00Z', 5 * 24), '2026-11-18')).toBe('2026-11-09') // Fri–Sun vs Mon–Tue
    expect(pickTypicalWeek(hourly('2026-11-14T06:00:00Z', 4 * 24), '2026-11-18')).toBe('2026-11-16') // Sat–Sun vs Mon–Tue
  })
  it('with no EWTN data, this week', () => {
    expect(pickTypicalWeek([], '2026-11-18')).toBe('2026-11-16')
  })
  it('a hole in the middle of a bracketed week means it is not fully imported', () => {
    const all = hourly('2026-11-08T06:00:00Z', 15 * 24)
    const holey = all.filter((_, i) => i < 9 * 24 || i >= 10 * 24) // drop Tue Nov 17 entirely
    expect(pickTypicalWeek(holey, '2026-11-18')).toBe('2026-11-09')
  })
})

describe('typicalWeekSegments', () => {
  it('one Mon–Sun week, typed, with overrides excluded', () => {
    const { monday, segments } = typicalWeekSegments(
      inputs({ ewtn: hourly('2026-11-08T06:00:00Z', 14 * 24), overrides: [oneOff({ date: '2026-11-10', start: '07:30', end: '09:00' })] }),
      'br', '2026-11-18',
    )
    expect(monday).toBe('2026-11-09')
    expect(segments[0].start).toBe(chicagoWallToUtc('2026-11-09', 0))
    expect(segments.at(-1)!.end).toBe(chicagoWallToUtc('2026-11-16', 0))
    expect(segments.some((s) => s.title === 'Special' || s.source === 'override')).toBe(false)
    const wake = segments.filter((s) => s.title === 'Wake Up!')
    expect(wake).toHaveLength(5)
    expect(wake.every((s) => s.type === 'local')).toBe(true)
    expect(segments.filter((s) => s.source === 'ewtn').every((s) => s.type === 'ewtn')).toBe(true)
  })
  it('never uses estimated EWTN: hours the import does not cover stay empty', () => {
    // Thu Nov 5 12:00 CT … Thu Nov 12 00:00 CT: 84 h in the week of Nov 2, 72 h in the week of Nov 9.
    const { monday, segments } = typicalWeekSegments(inputs({ ewtn: hourly('2026-11-05T18:00:00Z', 6 * 24 + 12) }), 'br', '2026-11-18')
    expect(monday).toBe('2026-11-02')
    expect(segments.some((s) => s.estimated)).toBe(false)
    expect(segments.filter((s) => s.start < chicagoWallToUtc('2026-11-05', 720)).map((s) => s.title)).toEqual(['Wake Up!', 'Wake Up!', 'Wake Up!', 'Wake Up!'])
  })
})

describe('specialsThisWeek', () => {
  it('lists overrides touching this Mon–Sun for the market, soonest first, as "Day time"', () => {
    const list = specialsThisWeek([
      oneOff({ id: 'a', title: 'Thanksgiving Mass', date: '2026-11-19', start: '10:00' }),
      oneOff({ id: 'b', title: 'Wake Up! (Best of)', date: '2026-11-10', endDate: '2026-11-17', start: '07:00', market: 'br' }),
      oneOff({ id: 'c', title: 'Next week', date: '2026-11-23' }),
      oneOff({ id: 'd', title: 'New Orleans only', date: '2026-11-19', market: 'nola' }),
      oneOff({ id: 'e', title: 'Novena', date: '2026-11-01', endDate: '2026-11-30', start: '18:30' }),
      oneOff({ id: 'f', title: 'Midnight Mass rehearsal', date: '2026-11-22', start: '00:00' }),
    ], 'br', '2026-11-18')
    expect(list).toEqual([
      { id: 'b', title: 'Wake Up! (Best of)', when: 'Mon–Tue 7:00 am' },
      { id: 'e', title: 'Novena', when: 'Mon–Sun 6:30 pm' },
      { id: 'a', title: 'Thanksgiving Mass', when: 'Thu 10:00 am' },
      { id: 'f', title: 'Midnight Mass rehearsal', when: 'Sun 12:00 am' },
    ])
  })
  it('shows an EWTN override as "EWTN programming in place of local shows", not its admin title', () => {
    const list = specialsThisWeek([oneOff({ id: 'x', airs: 'ewtn', title: 'EWTN (local programming off)', date: '2026-11-19', start: '10:00' })], 'br', '2026-11-18')
    expect(list).toEqual([{ id: 'x', title: 'EWTN programming in place of local shows', when: 'Thu 10:00 am' }])
  })
  it('works for nola, and a market "both" override appears for both markets', () => {
    const list = [
      oneOff({ id: 'n', title: 'New Orleans only', date: '2026-11-19', market: 'nola' }),
      oneOff({ id: 'b', title: 'Br only', date: '2026-11-19', market: 'br' }),
      oneOff({ id: 'x', title: 'Both markets', date: '2026-11-20', market: 'both' }),
    ]
    expect(specialsThisWeek(list, 'nola', '2026-11-18').map((s) => s.id)).toEqual(['n', 'x'])
    expect(specialsThisWeek(list, 'br', '2026-11-18').map((s) => s.id)).toEqual(['b', 'x'])
  })
  it('is empty when nothing touches this week', () => {
    expect(specialsThisWeek([oneOff({ date: '2026-11-30' })], 'br', '2026-11-18')).toEqual([])
  })
})
