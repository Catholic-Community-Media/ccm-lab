import { describe, expect, it } from 'vitest'
import { driveActionPatch, liveActionPatch, matchActionPatch, newDriveData } from '@/lib/pledge/actions'
import { statusLine } from '@/lib/pledge/statusLine'
import { pledgeState } from '@/lib/pledge/state'
import type { Match } from '@/lib/pledge/types'
import { at, drive, iso } from '../fixtures/pledge'

const D = '2027-10-05'
const patch = (r: { ok: boolean; patch?: Record<string, unknown> }) => (r.ok ? r.patch! : null)

describe('liveActionPatch', () => {
  it('Go live now: live with no end, stamped', () => {
    expect(patch(liveActionPatch(drive(), [], { kind: 'goLive' }, at(D, '11:00'), 'Christopher'))).toEqual({
      liveOverride: 'live', liveUntil: null, liveOverrideAt: iso(at(D, '11:00')), liveOverrideBy: 'Christopher' })
  })
  it('Extend adds to the current end (the auto block end, or an earlier extension), else to now', () => {
    expect(patch(liveActionPatch(drive(), [], { kind: 'extend', minutes: 30 }, at(D, '09:52'), 'C'))?.liveUntil).toBe(iso(at(D, '10:30')))
    const ext = drive({ liveOverride: 'live', liveUntil: iso(at(D, '10:30')), liveOverrideAt: iso(at(D, '09:52')) })
    expect(patch(liveActionPatch(ext, [], { kind: 'extend', minutes: 15 }, at(D, '10:20'), 'C'))?.liveUntil).toBe(iso(at(D, '10:45')))
    expect(patch(liveActionPatch(drive(), [], { kind: 'extend', minutes: 60 }, at(D, '11:00'), 'C'))?.liveUntil).toBe(iso(at(D, '12:00')))
  })
  it('until a time: must be later than now', () => {
    expect(patch(liveActionPatch(drive(), [], { kind: 'until', time: '11:15' }, at(D, '09:00'), 'C'))?.liveUntil).toBe(iso(at(D, '11:15')))
    expect(liveActionPatch(drive(), [], { kind: 'until', time: '08:00' }, at(D, '09:00'), 'C')).toEqual({ ok: false, error: 'Pick a time later than now.' })
  })
  it('End live now: off until the running auto segment ends, else back to Auto', () => {
    expect(patch(liveActionPatch(drive(), [], { kind: 'end' }, at(D, '09:00'), 'C'))).toMatchObject({ liveOverride: 'off', liveUntil: iso(at(D, '10:00')) })
    const manual = drive({ liveOverride: 'live', liveOverrideAt: iso(at(D, '12:00')) })
    expect(patch(liveActionPatch(manual, [], { kind: 'end' }, at(D, '12:30'), 'C'))).toMatchObject({ liveOverride: 'auto', liveUntil: null })
  })
  it('Back to Auto clears the override', () => {
    expect(patch(liveActionPatch(drive(), [], { kind: 'auto' }, at(D, '12:30'), 'C'))).toMatchObject({ liveOverride: 'auto', liveUntil: null })
  })
})

describe('driveActionPatch', () => {
  it('Start drive now pulls the start to today (and the end to at least today)', () => {
    expect(patch(driveActionPatch(drive(), 'start', at('2027-10-02', '09:00'), 'C'))).toMatchObject({ startDate: '2027-10-02T12:00:00.000Z', endDate: '2027-10-08T12:00:00.000Z', driveOverride: 'auto' })
    expect(patch(driveActionPatch(drive(), 'start', at('2027-10-20', '09:00'), 'C'))).toMatchObject({ endDate: '2027-10-20T12:00:00.000Z' })
  })
  it('End drive now ends today; refused before the drive starts', () => {
    expect(patch(driveActionPatch(drive(), 'end', at(D, '11:00'), 'C'))).toMatchObject({ endDate: `${D}T12:00:00.000Z`, driveOverride: 'off' })
    expect(driveActionPatch(drive(), 'end', at('2027-10-01', '11:00'), 'C')).toEqual({ ok: false, error: 'This drive hasn’t started yet.' })
  })
})

describe('matchActionPatch', () => {
  const m: Match = { id: 1, drive: 1, sponsor: 'KC', amount: 5000, start: iso(at(D, '08:00')), end: iso(at(D, '09:00')), override: 'auto', overrideUntil: null, overrideAt: null, overrideBy: null }
  it('Start now, Extend, End now, Back to Auto', () => {
    expect(patch(matchActionPatch(m, { kind: 'start' }, at(D, '07:30'), 'C'))).toMatchObject({ override: 'on', overrideUntil: null })
    expect(patch(matchActionPatch(m, { kind: 'extend', minutes: 15 }, at(D, '08:50'), 'C'))?.overrideUntil).toBe(iso(at(D, '09:15')))
    expect(patch(matchActionPatch(m, { kind: 'end' }, at(D, '08:30'), 'C'))).toMatchObject({ override: 'off', overrideUntil: iso(at(D, '09:00')) })
    expect(patch(matchActionPatch(m, { kind: 'auto' }, at(D, '08:30'), 'C'))).toMatchObject({ override: 'auto', overrideUntil: null })
  })
})

describe('newDriveData', () => {
  it('copies goal, clubs (counts reset), block, phones, Zeffy form; resets numbers and overrides', () => {
    const prev = drive({ goal: 30000, total: 31000, clubs: [{ id: 'x', name: 'Coffee Club', zeffyUrl: 'https://www.zeffy.com/en-US/ticketing/coffee', newMembers: 12 }], phoneBr: '225-555-0100', zeffyUrl: 'https://www.zeffy.com/en-US/donation-form/fall' })
    expect(newDriveData(prev, { name: 'Spring 2028', startDate: '2028-04-03', endDate: '2028-04-07' })).toEqual({
      name: 'Spring 2028', startDate: '2028-04-03T12:00:00.000Z', endDate: '2028-04-07T12:00:00.000Z', goal: 30000, total: 0, giftCount: 0,
      clubs: [{ name: 'Coffee Club', zeffyUrl: 'https://www.zeffy.com/en-US/ticketing/coffee', newMembers: 0 }],
      zeffyUrl: 'https://www.zeffy.com/en-US/donation-form/fall', liveBlock: { start: '07:00', end: '10:00' }, phoneBr: '225-555-0100', phoneNola: null, thankYou: 'auto', thankYouDays: 7,
    })
  })
  it('first drive ever: the three clubs and the 7–10 block', () => {
    expect(newDriveData(null, { name: 'Fall 2027', startDate: '2027-10-04', endDate: '2027-10-08' }).clubs.map((c) => c.name))
      .toEqual(['Coffee Club', 'St. Carlo Acutis Club', 'Blessed Fulton Sheen Circle'])
  })
})

describe('statusLine', () => {
  it('says the state, where it came from and who set it', () => {
    const d = drive({ liveOverride: 'live', liveUntil: iso(at(D, '10:30')), liveOverrideAt: iso(at(D, '09:52')), liveOverrideBy: 'Christopher' })
    expect(statusLine(d, pledgeState(d, [], at(D, '10:00')), [], at(D, '10:00'))).toBe('LIVE · manual · until 10:30 AM · set by Christopher at 9:52 AM')
    expect(statusLine(drive(), pledgeState(drive(), [], at(D, '11:00')), [], at(D, '11:00'))).toBe('OFF AIR · auto · Live pledge drive returns tomorrow 7:00–10:00 AM')
    expect(statusLine(drive(), pledgeState(drive(), [], at(D, '08:00')), [], at(D, '08:00'))).toBe('LIVE · auto · until 10:00 AM')
    expect(statusLine(drive(), pledgeState(drive(), [], at('2027-09-01', '08:00')), [], at('2027-09-01', '08:00'))).toBe('OFF · drive starts Mon Oct 4')
  })
})
