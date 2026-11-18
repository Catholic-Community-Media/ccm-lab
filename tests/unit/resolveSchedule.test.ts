import { describe, expect, it } from 'vitest'
import { extendEwtn, onNow, resolveSchedule } from '@/lib/schedule/resolve'
import type { EwtnEntry, LocalSlot, OneOff, ScheduleInputs } from '@/lib/schedule/types'

const at = (iso: string) => Date.parse(iso)
const hourly = (fromIso: string, hours: number, title = 'EWTN'): EwtnEntry[] =>
  Array.from({ length: hours }, (_, i) => ({
    start: new Date(at(fromIso) + i * 3600_000).toISOString(),
    end: new Date(at(fromIso) + (i + 1) * 3600_000).toISOString(),
    title: `${title} ${i}`,
  }))
const slot = (p: Partial<LocalSlot>): LocalSlot => ({ id: 's', title: 'Wake Up!', days: [1, 2, 3, 4, 5], start: '07:00', end: '08:00', market: 'both', live: false, video: false, pledgeSegment: false, encore: false, ...p })
const oneOff = (p: Partial<OneOff>): OneOff => ({ id: 'o', airs: 'program', date: '2026-11-09', start: '07:30', end: '09:00', market: 'both', title: 'Special', live: false, video: false, pledgeSegment: false, ...p })
const inputs = (p: Partial<ScheduleInputs>): ScheduleInputs => ({ ewtn: [], slots: [], overrides: [], shows: [], ...p })

// Monday 2026-11-09, CST: 06:00 CT = 12:00Z
const MON_0600 = at('2026-11-09T12:00:00Z')
const MON_1000 = at('2026-11-09T16:00:00Z')
const day = hourly('2026-11-09T06:00:00Z', 24) // Monday 00:00–24:00 CT
const titles = (segs: { title: string; start: number; end: number }[]) =>
  segs.map((s) => `${new Date(s.start).toISOString().slice(11, 16)}-${new Date(s.end).toISOString().slice(11, 16)} ${s.title}`)

describe('resolveSchedule', () => {
  it('local slots and one-offs carry airing: live only when flagged', () => {
    const live = resolveSchedule(inputs({ ewtn: day, slots: [slot({ live: true })] }), 'br', MON_0600, MON_1000)
    expect(live[1].airing).toBe('live')
    const notLive = resolveSchedule(inputs({ ewtn: day, slots: [slot({ live: false })] }), 'br', MON_0600, MON_1000)
    expect(notLive[1].airing).toBeUndefined()
    const one = resolveSchedule(inputs({ ewtn: day, overrides: [oneOff({ live: true })] }), 'br', MON_0600, MON_1000)
    expect(one.find((s) => s.source === 'override')?.airing).toBe('live')
    const oneNot = resolveSchedule(inputs({ ewtn: day, overrides: [oneOff({})] }), 'br', MON_0600, MON_1000)
    expect(oneNot.find((s) => s.source === 'override')?.airing).toBeUndefined()
  })
  it('EWTN only, clipped to the range', () => {
    expect(titles(resolveSchedule(inputs({ ewtn: day }), 'br', MON_0600, MON_1000))).toEqual([
      '12:00-13:00 EWTN 6', '13:00-14:00 EWTN 7', '14:00-15:00 EWTN 8', '15:00-16:00 EWTN 9',
    ])
  })
  it('a local slot replaces EWTN 7–8 AM on weekdays', () => {
    const r = resolveSchedule(inputs({ ewtn: day, slots: [slot({})] }), 'br', MON_0600, MON_1000)
    expect(titles(r)).toEqual(['12:00-13:00 EWTN 6', '13:00-14:00 Wake Up!', '14:00-15:00 EWTN 8', '15:00-16:00 EWTN 9'])
    expect(r[1].source).toBe('local')
  })
  it('trims partially covered EWTN programs at both edges', () => {
    const r = resolveSchedule(inputs({ ewtn: day, slots: [slot({ start: '07:30', end: '08:15' })] }), 'br', MON_0600, MON_1000)
    expect(titles(r)).toEqual(['12:00-13:00 EWTN 6', '13:00-13:30 EWTN 7', '13:30-14:15 Wake Up!', '14:15-15:00 EWTN 8', '15:00-16:00 EWTN 9'])
  })
  it('market-specific local beats both; the other market keeps both', () => {
    const i = inputs({ ewtn: day, slots: [slot({ id: 'a' }), slot({ id: 'b', title: 'NOLA Hour', market: 'nola' })] })
    expect(titles(resolveSchedule(i, 'nola', MON_0600, MON_1000))[1]).toBe('13:00-14:00 NOLA Hour')
    expect(titles(resolveSchedule(i, 'br', MON_0600, MON_1000))[1]).toBe('13:00-14:00 Wake Up!')
  })
  it('one-off beats local and EWTN, only on its date and market', () => {
    const i = inputs({ ewtn: day, slots: [slot({})], overrides: [oneOff({ market: 'nola' })] })
    expect(titles(resolveSchedule(i, 'nola', MON_0600, MON_1000))).toEqual(['12:00-13:00 EWTN 6', '13:00-13:30 Wake Up!', '13:30-15:00 Special', '15:00-16:00 EWTN 9'])
    expect(titles(resolveSchedule(i, 'br', MON_0600, MON_1000))[1]).toBe('13:00-14:00 Wake Up!')
  })
  it('a one-off with an end date repeats every day in the range, inclusive', () => {
    const week = hourly('2026-11-09T06:00:00Z', 24 * 4) // Mon–Thu
    const i = inputs({ ewtn: week, overrides: [oneOff({ date: '2026-11-09', endDate: '2026-11-10', start: '07:00', end: '08:00' })] })
    const at7 = (ymdZ: string) => resolveSchedule(i, 'br', at(`${ymdZ}T13:00:00Z`), at(`${ymdZ}T14:00:00Z`))[0].title
    expect([at7('2026-11-09'), at7('2026-11-10'), at7('2026-11-11')]).toEqual(['Special', 'Special', 'EWTN 55'])
  })
  it('an EWTN one-off cancels local programming and shows EWTN in that window', () => {
    const i = inputs({ ewtn: day, slots: [slot({})], overrides: [oneOff({ id: 'x', airs: 'ewtn', title: 'EWTN', start: '07:00', end: '08:00' })] })
    const r = resolveSchedule(i, 'br', MON_0600, MON_1000)
    expect(titles(r)).toEqual(['12:00-13:00 EWTN 6', '13:00-14:00 EWTN 7', '14:00-15:00 EWTN 8', '15:00-16:00 EWTN 9'])
    expect(r[1]).toMatchObject({ source: 'ewtn', refId: 'x', video: false })
  })
  it('an EWTN one-off over a date range only applies on those dates and that market', () => {
    const week = hourly('2026-11-09T06:00:00Z', 24 * 3) // Mon–Wed
    const i = inputs({ ewtn: week, slots: [slot({})], overrides: [oneOff({ airs: 'ewtn', title: 'EWTN', market: 'br', date: '2026-11-09', endDate: '2026-11-10', start: '07:00', end: '08:00' })] })
    const at7 = (m: 'br' | 'nola', ymdZ: string) => resolveSchedule(i, m, at(`${ymdZ}T13:00:00Z`), at(`${ymdZ}T14:00:00Z`))[0].source
    expect([at7('br', '2026-11-09'), at7('br', '2026-11-10'), at7('br', '2026-11-11'), at7('nola', '2026-11-09')]).toEqual(['ewtn', 'ewtn', 'local', 'local'])
  })
  it('an EWTN one-off with no EWTN data leaves a gap rather than the cancelled program', () => {
    const r = resolveSchedule(inputs({ slots: [slot({})], overrides: [oneOff({ airs: 'ewtn', title: 'EWTN', start: '07:00', end: '08:00' })] }), 'br', MON_0600, MON_1000)
    expect(r).toEqual([])
  })
  it('a one-off program beats an EWTN one-off', () => {
    const i = inputs({ ewtn: day, slots: [slot({})], overrides: [
      oneOff({ id: 'c', airs: 'ewtn', title: 'EWTN', date: '2026-11-02', endDate: '2026-11-13', start: '07:00', end: '08:00' }),
      oneOff({ id: 'p', title: 'Wake Up! (Best of)', start: '07:00', end: '08:00' }),
    ] })
    expect(titles(resolveSchedule(i, 'br', MON_0600, MON_1000))[1]).toBe('13:00-14:00 Wake Up! (Best of)')
  })
  it('weekday filter, effective dates', () => {
    const sun = resolveSchedule(inputs({ ewtn: hourly('2026-11-08T06:00:00Z', 24), slots: [slot({})] }), 'br', at('2026-11-08T12:00:00Z'), at('2026-11-08T16:00:00Z'))
    expect(sun.every((s) => s.source === 'ewtn')).toBe(true)
    const ended = resolveSchedule(inputs({ ewtn: day, slots: [slot({ effectiveTo: '2026-11-08' })] }), 'br', MON_0600, MON_1000)
    expect(ended.every((s) => s.source === 'ewtn')).toBe(true)
    const notYet = resolveSchedule(inputs({ ewtn: day, slots: [slot({ effectiveFrom: '2026-11-10' })] }), 'br', MON_0600, MON_1000)
    expect(notYet.every((s) => s.source === 'ewtn')).toBe(true)
  })
  it('keeps 7 AM local across DST (UTC time shifts by an hour)', () => {
    const before = resolveSchedule(inputs({ slots: [slot({ days: [6] })] }), 'br', at('2026-10-31T00:00:00Z'), at('2026-11-01T00:00:00Z'))
    const after = resolveSchedule(inputs({ slots: [slot({ days: [0] })] }), 'br', at('2026-11-01T06:00:00Z'), at('2026-11-02T06:00:00Z'))
    expect(new Date(before[0].start).toISOString()).toBe('2026-10-31T12:00:00.000Z')
    expect(new Date(after[0].start).toISOString()).toBe('2026-11-01T13:00:00.000Z')
  })
  it('a slot past midnight (end ≤ start) runs into the next day, including from the day before the range', () => {
    const r = resolveSchedule(inputs({ slots: [slot({ days: [0], start: '23:00', end: '01:00' })] }), 'br', at('2026-11-09T06:00:00Z'), at('2026-11-09T08:00:00Z'))
    expect(titles(r)).toEqual(['06:00-07:00 Wake Up!'])
  })
  it('matched EWTN titles use the show name and slug (visible shows only link)', () => {
    const r = resolveSchedule(inputs({ ewtn: [{ start: '2026-11-09T13:00:00Z', end: '2026-11-09T14:00:00Z', title: 'Take 2 w/Jerry & Debbie', airing: 'encore' }], shows: [{ slug: 'take-2', name: 'Take 2 with Jerry & Debbie', aliases: [], visible: true }] }), 'br', MON_0600, MON_1000)
    expect(r[0]).toMatchObject({ title: 'Take 2 with Jerry & Debbie', showSlug: 'take-2', airing: 'encore', source: 'ewtn' })
  })
  it('carries video and pledgeSegment flags', () => {
    const r = resolveSchedule(inputs({ slots: [slot({ video: true, pledgeSegment: true })] }), 'br', MON_0600, MON_1000)
    expect(r[0]).toMatchObject({ video: true, pledgeSegment: true })
  })
})

describe('extendEwtn', () => {
  it('repeats the last week (Chicago wall clock) when data runs out, marked estimated', () => {
    const week = hourly('2026-11-02T06:00:00Z', 24 * 7) // Mon 11/2 00:00 CT .. Mon 11/9 00:00 CT
    const ext = extendEwtn(week, at('2026-11-10T06:00:00Z'))
    const added = ext.filter((e) => e.estimated)
    expect(added[0]).toMatchObject({ start: '2026-11-09T06:00:00.000Z', title: 'EWTN 0', estimated: true })
    expect(at(ext.at(-1)!.end)).toBeGreaterThanOrEqual(at('2026-11-10T06:00:00Z'))
  })
  it('is bounded: a far-future untilMs adds at most 4 extension weeks, quickly', () => {
    const week = hourly('2026-11-02T06:00:00Z', 24 * 7)
    const t0 = Date.now()
    const ext = extendEwtn(week, at('2040-01-01T00:00:00Z'))
    expect(Date.now() - t0).toBeLessThan(1000)
    expect(ext.length).toBeLessThanOrEqual(week.length * 5)
  })
  it('returns input unchanged when it already covers the range, and [] stays []', () => {
    expect(extendEwtn(day, at('2026-11-09T12:00:00Z'))).toEqual(day)
    expect(extendEwtn([], at('2026-11-20T00:00:00Z'))).toEqual([])
  })
})

describe('onNow', () => {
  it('finds current and next', () => {
    const segs = resolveSchedule(inputs({ ewtn: day }), 'br', MON_0600, MON_1000)
    const r = onNow(segs, at('2026-11-09T13:30:00Z'))
    expect([r.current?.title, r.next?.title]).toEqual(['EWTN 7', 'EWTN 8'])
    expect(onNow([], MON_0600)).toEqual({})
  })
})
