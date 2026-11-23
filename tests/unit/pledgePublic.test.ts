import { describe, expect, it } from 'vitest'
import { toPublic } from '@/lib/pledge/publicView'
import { overlappingDrive, validateShoutout } from '@/lib/pledge/validate'
import type { Shoutout } from '@/lib/pledge/types'
import { at, drive } from '../fixtures/pledge'

const D = '2027-10-05'
const so = (o: Partial<Shoutout>): Shoutout => ({ id: 1, drive: 1, firstName: 'Maria', place: 'St. Mary, New Roads', tier: '365', club: null, note: 'Loves Wake Up!', anonymous: false, status: 'approved', approvedAt: '2027-10-05T13:00:00.000Z', createdAt: '2027-10-05T12:59:00.000Z', ...o })

describe('toPublic', () => {
  const d = drive({ total: 14250, giftCount: 88, zeffyUrl: 'https://www.zeffy.com/en-US/donation-form/fall-2027', clubs: [
    { name: 'Coffee Club', zeffyUrl: 'https://www.zeffy.com/en-US/ticketing/coffee-club', newMembers: 12 }, { name: 'St. Carlo Acutis Club', zeffyUrl: null, newMembers: 3 }] })
  it('Anonymous names never leave the server; notes never appear; only approved shout-outs of this drive', () => {
    const p = toPublic({ drive: d, matches: [], slots: [], now: at(D, '08:00'), fallbackPhone: null, shoutouts: [
      so({ id: 1 }), so({ id: 2, anonymous: true, firstName: 'Secret' }), so({ id: 3, status: 'new' }), so({ id: 4, drive: 9 }) ] })
    expect(p.shoutouts.map((s) => s.name)).toEqual(['Maria', 'Anonymous'])
    expect(JSON.stringify(p)).not.toContain('Secret')
    expect(JSON.stringify(p)).not.toContain('Loves Wake Up!')
  })
  it('newest approved first, at most 30', () => {
    const many = Array.from({ length: 40 }, (_, i) => so({ id: i + 1, approvedAt: new Date(at(D, '07:00') + i * 60_000).toISOString() }))
    const p = toPublic({ drive: d, matches: [], slots: [], now: at(D, '08:00'), fallbackPhone: null, shoutouts: many })
    expect(p.shoutouts).toHaveLength(30)
    expect(p.shoutouts[0].id).toBe(40)
  })
  it('club JOIN links are Zeffy embed URLs (or null); drive Zeffy is a form path; phones fall back', () => {
    const p = toPublic({ drive: d, matches: [], shoutouts: [], slots: [], now: at(D, '08:00'), fallbackPhone: '225-555-0199' })
    expect(p.drive?.clubs).toEqual([
      { name: 'Coffee Club', newMembers: 12, joinUrl: 'https://www.zeffy.com/embed/ticketing/coffee-club' },
      { name: 'St. Carlo Acutis Club', newMembers: 3, joinUrl: null }])
    expect(p.drive?.zeffyPath).toBe('/en-US/embed/donation-form/fall-2027')
    expect(p.drive?.phones).toEqual({ br: '225-555-0199', nola: '225-555-0199' })
    expect(p.state).toBe('live')
    expect(p.liveUntil).toBe(new Date(at(D, '10:00')).toISOString())
  })
  it('off: no drive, no shout-outs, no match', () => {
    expect(toPublic({ drive: null, matches: [], shoutouts: [so({})], slots: [], now: at(D, '08:00'), fallbackPhone: null }))
      .toEqual({ state: 'off', source: 'auto', liveUntil: null, next: null, drive: null, match: null, shoutouts: [] })
  })
  it('offAir carries the next-segment label', () => {
    expect(toPublic({ drive: d, matches: [], shoutouts: [], slots: [], now: at(D, '11:00'), fallbackPhone: null }).next?.label).toBe('Live pledge drive returns tomorrow 7:00–10:00 AM')
  })
})

describe('validateShoutout', () => {
  const clubs = ['Coffee Club']
  it('cleans and accepts', () => {
    expect(validateShoutout({ firstName: ' Maria ', place: 'New Roads', tier: '100', club: 'Coffee Club', anonymous: true, note: '' }, clubs))
      .toEqual({ ok: true, data: { firstName: 'Maria', place: 'New Roads', tier: '100', club: 'Coffee Club', anonymous: true, note: null } })
  })
  it('per-field errors', () => {
    const r = validateShoutout({ firstName: '', place: 'x'.repeat(81), tier: '250', club: 'Chess Club' }, clubs)
    expect(r).toEqual({ ok: false, errors: { firstName: 'Enter a first name.', place: 'Keep the place under 80 characters.', tier: 'Pick a gift level.', club: 'Pick a club from the list.' } })
  })
})

describe('overlappingDrive', () => {
  it('finds another drive whose dates overlap', () => {
    const others = [drive({ id: 2, startDate: '2027-10-08', endDate: '2027-10-12' })]
    expect(overlappingDrive({ id: 1, startDate: '2027-10-04', endDate: '2027-10-08' }, others)?.id).toBe(2)
    expect(overlappingDrive({ id: 1, startDate: '2027-10-04', endDate: '2027-10-07' }, others)).toBeNull()
    expect(overlappingDrive({ id: 2, startDate: '2027-10-08', endDate: '2027-10-12' }, others)).toBeNull() // itself
  })
})
