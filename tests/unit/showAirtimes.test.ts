import { describe, expect, it } from 'vitest'
import { findOverlaps, parseAirtime, slotsFromShows, type Airtime } from '@/lib/schedule/airtimes'
import { resolveSchedule } from '@/lib/schedule/resolve'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'

const at = (p: Partial<Airtime>): Airtime => ({ days: ['1'], start: '13:00', end: '14:00', market: 'both', live: false, video: false, pledgeSegment: false, encore: false, ...p })
const show = (id: number, name: string, airtimes: Airtime[]) => ({ id, name, slug: name.toLowerCase().replace(/\W+/g, '-'), hosts: 'Host', airtimes })

describe('slotsFromShows', () => {
  it('one LocalSlot per airtime row: show name, hosts and slug; row id; encore kept', () => {
    const slots = slotsFromShows([show(1, 'Christ is the Answer', [at({ id: 'r1', days: ['1', '2'] }), at({ id: 'r2', days: ['0'], start: '18:00', end: '19:00', encore: true })])])
    expect(slots).toEqual([
      { id: 'r1', title: 'Christ is the Answer', host: 'Host', showSlug: 'christ-is-the-answer', days: [1, 2], start: '13:00', end: '14:00', market: 'both', effectiveFrom: undefined, effectiveTo: undefined, live: false, video: false, pledgeSegment: false, encore: false },
      expect.objectContaining({ id: 'r2', days: [0], encore: true }),
    ])
  })
  it('an encore airs as "(Encore)" with airing encore', () => {
    const slots = slotsFromShows([show(1, 'Christ is the Answer', [at({ id: 'r2', days: ['0'], start: '18:00', end: '19:00', encore: true })])])
    const from = chicagoWallToUtc('2026-11-15', 0)
    const segs = resolveSchedule({ ewtn: [], slots, overrides: [], shows: [{ slug: 'christ-is-the-answer', name: 'Christ is the Answer', aliases: [], visible: true, producedBy: 'other' }] }, 'br', from, from + 86_400_000)
    expect(segs[0]).toMatchObject({ title: 'Christ is the Answer (Encore)', airing: 'encore', showSlug: 'christ-is-the-answer', refId: 'r2' })
  })
})

describe('findOverlaps', () => {
  const others = [show(2, 'Wake Up!', [at({ id: 'w', days: ['1', '2', '3', '4', '5'], start: '07:00', end: '08:00' })])]
  it('refuses an overlap with another show on a shared day and market, naming it', () => {
    expect(findOverlaps({ showId: 1, showName: 'New', airtimes: [at({ days: ['3'], start: '07:30', end: '08:30' })] }, others))
      .toEqual(['Overlaps Wake Up! (Mon–Fri 7:00 AM–8:00 AM, both markets)'])
  })
  it('touching times, other days, other markets and its own rows are fine', () => {
    expect(findOverlaps({ showId: 1, showName: 'New', airtimes: [at({ days: ['1'], start: '08:00', end: '09:00' })] }, others)).toEqual([])
    expect(findOverlaps({ showId: 1, showName: 'New', airtimes: [at({ days: ['6'], start: '07:00', end: '08:00' })] }, others)).toEqual([])
    const brOnly = [show(2, 'BR show', [at({ market: 'br' })])]
    expect(findOverlaps({ showId: 1, showName: 'New', airtimes: [at({ market: 'nola' })] }, brOnly)).toEqual([])
    expect(findOverlaps({ showId: 2, showName: 'Wake Up!', airtimes: [at({ id: 'w', days: ['1'], start: '07:00', end: '08:00' })] }, others)).toEqual([])
  })
  it('runs past midnight: Sat 11 PM–1 AM hits a Sun 12:30 AM show', () => {
    const late = [show(3, 'Night', [at({ days: ['0'], start: '00:30', end: '01:00' })])]
    expect(findOverlaps({ showId: 1, showName: 'New', airtimes: [at({ days: ['6'], start: '23:00', end: '01:00' })] }, late)).toHaveLength(1)
  })
  it('effective dates that never meet do not overlap', () => {
    const old = [show(4, 'Old', [at({ effectiveTo: '2026-01-31' })])]
    expect(findOverlaps({ showId: 1, showName: 'New', airtimes: [at({ effectiveFrom: '2026-02-01' })] }, old)).toEqual([])
  })
  it('two rows of the same save that overlap each other are refused', () => {
    expect(findOverlaps({ showId: null, showName: 'New', airtimes: [at({}), at({ start: '13:30', end: '14:30' })] }, [])).toEqual(['Two of New’s airtimes overlap (Mon 1:00 PM–2:00 PM)'])
  })
})

describe('parseAirtime', () => {
  it('accepts a valid row and refuses Live + Encore, no days, bad times', () => {
    expect(parseAirtime(at({}))).toEqual({ ok: true, airtime: at({}) })
    expect(parseAirtime(at({ live: true, encore: true }))).toEqual({ ok: false, error: 'An airtime can’t be both Live and Encore.' })
    expect(parseAirtime(at({ days: [] }))).toEqual({ ok: false, error: 'Pick at least one day.' })
    expect(parseAirtime(at({ start: '13:10' }))).toEqual({ ok: false, error: 'Pick a start and end time.' })
    expect(parseAirtime(at({ start: '14:00', end: '14:00' }))).toEqual({ ok: false, error: 'The end time must differ from the start.' })
  })
})
