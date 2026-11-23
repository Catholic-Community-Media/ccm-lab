import { describe, expect, it } from 'vitest'
import { activeMatch, isStale, liveInfo, nextLabel, nextSegment, pickActiveDrive, pledgeState, segmentsFor, volunteerDrive } from '@/lib/pledge/state'
import type { Match } from '@/lib/pledge/types'
import { at, drive, iso } from '../fixtures/pledge'

const D = '2027-10-05' // a Tuesday inside the drive (Mon Oct 4 – Fri Oct 8, 2027)

describe('isStale', () => {
  it('an override set before today (Chicago) has expired; today’s has not', () => {
    expect(isStale(iso(at('2027-10-04', '23:30')), at(D, '00:10'))).toBe(true)
    expect(isStale(iso(at(D, '00:05')), at(D, '23:58'))).toBe(false)
    expect(isStale(null, at(D, '08:00'))).toBe(true)
  })
})

describe('segmentsFor', () => {
  it('uses the default live block, or the day’s own segments', () => {
    expect(segmentsFor(drive(), D)).toEqual([{ start: at(D, '07:00'), end: at(D, '10:00') }])
    const d = drive({ dayOverrides: [{ date: D, segments: [{ start: '13:00', end: '14:00' }, { start: '07:00', end: '09:00' }] }] })
    expect(segmentsFor(d, D)).toEqual([{ start: at(D, '07:00'), end: at(D, '09:00') }, { start: at(D, '13:00'), end: at(D, '14:00') }])
    expect(segmentsFor(drive({ dayOverrides: [{ date: D, segments: [] }] }), D)).toEqual([]) // no live segment that day
  })
})

describe('pledgeState', () => {
  it('auto: live inside the block, offAir outside it, off before the drive', () => {
    expect(pledgeState(drive(), [], at(D, '08:00'))).toEqual({ state: 'live', source: 'auto', liveUntil: at(D, '10:00') })
    expect(pledgeState(drive(), [], at(D, '10:00')).state).toBe('offAir')
    expect(pledgeState(drive(), [], at('2027-10-03', '08:00')).state).toBe('off')
    expect(pledgeState(null, [], at(D, '08:00')).state).toBe('off')
  })
  it('a schedule slot flagged pledgeSegment also makes it live', () => {
    expect(pledgeState(drive(), [{ start: at(D, '17:00'), end: at(D, '18:00') }], at(D, '17:30')).state).toBe('live')
  })
  it('manual live stays on until stopped, or until liveUntil, then Auto takes over', () => {
    const goLive = drive({ liveOverride: 'live', liveOverrideAt: iso(at(D, '11:00')) })
    expect(pledgeState(goLive, [], at(D, '15:00'))).toEqual({ state: 'live', source: 'manual', liveUntil: null })
    const ext = drive({ liveOverride: 'live', liveUntil: iso(at(D, '10:30')), liveOverrideAt: iso(at(D, '09:52')) })
    expect(pledgeState(ext, [], at(D, '10:15'))).toEqual({ state: 'live', source: 'manual', liveUntil: at(D, '10:30') })
    expect(pledgeState(ext, [], at(D, '10:30')).state).toBe('offAir')
  })
  it('a manual override from yesterday is ignored (the 11:59 PM reset)', () => {
    const stale = drive({ liveOverride: 'live', liveOverrideAt: iso(at('2027-10-04', '15:00')) })
    expect(pledgeState(stale, [], at(D, '12:00'))).toEqual({ state: 'offAir', source: 'auto', liveUntil: null })
  })
  it('manual off inside a segment holds until liveUntil', () => {
    const off = drive({ liveOverride: 'off', liveUntil: iso(at(D, '10:00')), liveOverrideAt: iso(at(D, '08:30')) })
    expect(pledgeState(off, [], at(D, '09:00'))).toEqual({ state: 'offAir', source: 'manual', liveUntil: null })
  })
  it('End drive now (endDate today + off override) → ended today and through the Thank You days', () => {
    const ended = drive({ endDate: D, driveOverride: 'off', driveOverrideAt: iso(at(D, '11:00')) })
    expect(pledgeState(ended, [], at(D, '12:00')).state).toBe('ended')
    expect(pledgeState(ended, [], at('2027-10-12', '12:00')).state).toBe('ended') // D + 7 days
    expect(pledgeState(ended, [], at('2027-10-13', '12:00')).state).toBe('off')
  })
  it('Thank You: on keeps it, off ends it now', () => {
    expect(pledgeState(drive({ thankYou: 'on' }), [], at('2027-12-01', '12:00')).state).toBe('ended')
    expect(pledgeState(drive({ thankYou: 'off' }), [], at('2027-10-09', '12:00')).state).toBe('off')
  })
})

describe('liveInfo across DST', () => {
  it('the 7–10 block is wall clock on the fall-back Sunday', () => {
    const sun = '2027-11-07'
    const d = drive({ startDate: sun, endDate: sun })
    expect(liveInfo(d, [], at(sun, '07:30')).on).toBe(true)
    expect(at(sun, '10:00') - at(sun, '07:00')).toBe(3 * 3600_000)
  })
})

describe('nextSegment / nextLabel', () => {
  it('later today, tomorrow, or a weekday; none after the last day', () => {
    const multi = drive({ dayOverrides: [{ date: D, segments: [{ start: '07:00', end: '10:00' }, { start: '13:00', end: '14:00' }] }] })
    const s1 = nextSegment(multi, [], at(D, '11:00'))!
    expect(nextLabel(s1, at(D, '11:00'))).toBe('Live pledge drive returns today 1:00–2:00 PM')
    const s2 = nextSegment(drive(), [], at(D, '11:00'))!
    expect(nextLabel(s2, at(D, '11:00'))).toBe('Live pledge drive returns tomorrow 7:00–10:00 AM')
    const skip = drive({ dayOverrides: [{ date: '2027-10-06', segments: [] }] })
    expect(nextLabel(nextSegment(skip, [], at(D, '11:00'))!, at(D, '11:00'))).toBe('Live pledge drive returns Thursday 7:00–10:00 AM')
    expect(nextSegment(drive(), [], at('2027-10-08', '11:00'))).toBeNull()
    expect(nextLabel({ start: at(D, '11:00'), end: at(D, '13:00') }, at(D, '08:00'))).toBe('Live pledge drive returns today 11:00 AM–1:00 PM')
  })
})

describe('activeMatch', () => {
  const m = (o: Partial<Match> = {}): Match => ({ id: 1, drive: 1, sponsor: 'Knights of Columbus', amount: 5000, start: iso(at(D, '08:00')), end: iso(at(D, '09:00')), override: 'auto', overrideUntil: null, overrideAt: null, overrideBy: null, ...o })
  it('auto inside its window, with the window end as endsAt', () => {
    expect(activeMatch([m()], at(D, '08:30'))).toEqual({ match: m(), endsAt: at(D, '09:00') })
    expect(activeMatch([m()], at(D, '09:00'))).toBeNull()
  })
  it('manual on / extend / off; stale overrides ignored', () => {
    const on = m({ override: 'on', overrideAt: iso(at(D, '07:00')) })
    expect(activeMatch([on], at(D, '07:10'))?.endsAt).toBeNull()
    const ext = m({ override: 'on', overrideUntil: iso(at(D, '09:30')), overrideAt: iso(at(D, '08:55')) })
    expect(activeMatch([ext], at(D, '09:15'))?.endsAt).toBe(at(D, '09:30'))
    const off = m({ override: 'off', overrideUntil: iso(at(D, '09:00')), overrideAt: iso(at(D, '08:20')) })
    expect(activeMatch([off], at(D, '08:30'))).toBeNull()
    const stale = m({ override: 'on', overrideAt: iso(at('2027-10-04', '10:00')) })
    expect(activeMatch([stale], at(D, '12:00'))).toBeNull()
  })
  it('the earliest-starting active match wins', () => {
    const a = m({ id: 2, sponsor: 'A', start: iso(at(D, '08:15')) }), b = m({ id: 3, sponsor: 'B' })
    expect(activeMatch([a, b], at(D, '08:30'))?.match.sponsor).toBe('B')
  })
})

describe('pickActiveDrive / volunteerDrive', () => {
  const fall = drive(), spring = drive({ id: 2, name: 'Spring 2028', startDate: '2028-04-03', endDate: '2028-04-07' })
  it('the drive that is on, else the one in its Thank You period, else none', () => {
    expect(pickActiveDrive([spring, fall], [], at(D, '08:00'))?.id).toBe(1)
    expect(pickActiveDrive([spring, fall], [], at('2027-10-10', '08:00'))?.id).toBe(1)
    expect(pickActiveDrive([spring, fall], [], at('2027-12-01', '08:00'))).toBeNull()
  })
  it('volunteers can sign in the day before a drive and during it', () => {
    expect(volunteerDrive([fall], at('2027-10-03', '18:00'))?.id).toBe(1)
    expect(volunteerDrive([fall], at('2027-10-09', '08:00'))).toBeNull()
  })
})
