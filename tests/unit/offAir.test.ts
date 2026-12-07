import { describe, expect, it } from 'vitest'
import { OFF_AIR_DAYS, planOffAir, type OffAirShow } from '@/lib/shows/offAir'

const DAY = 86_400_000
const NOW = Date.parse('2026-12-30T08:00:00Z')
const ago = (d: number) => new Date(NOW - d * DAY).toISOString()
const entry = (title: string) => ({ start: '2026-12-30T10:00:00Z', end: '2026-12-30T11:00:00Z', title })
const show = (o: Partial<OffAirShow> & { id: number; name: string }): OffAirShow =>
  ({ aliases: [], visible: true, producedBy: 'ewtn', hasAirtimes: false, keepWhenOffAir: false, lastOnEwtnAt: null, offAirSince: null, ...o })

describe('planOffAir', () => {
  it('stamps every show seen on the schedule, matching names and aliases', () => {
    const p = planOffAir([show({ id: 1, name: 'Advent with EWTN' }), show({ id: 2, name: 'Holy Rosary', aliases: ['The Holy Rosary'] })],
      [entry('ADVENT WITH EWTN'), entry('The Holy Rosary')], NOW)
    expect(p.seen.sort()).toEqual([1, 2])
    expect(p.hide).toEqual([])
  })

  it(`hides a visible show that has been off EWTN's schedule for ${OFF_AIR_DAYS} days`, () => {
    const p = planOffAir([show({ id: 1, name: 'Advent with EWTN', lastOnEwtnAt: ago(OFF_AIR_DAYS) })], [entry('Other')], NOW)
    expect(p.hide).toEqual([1])
  })

  it('waits until the threshold', () => {
    const p = planOffAir([show({ id: 1, name: 'Advent with EWTN', lastOnEwtnAt: ago(OFF_AIR_DAYS - 1) })], [entry('Other')], NOW)
    expect(p.hide).toEqual([])
  })

  it('never hides shows CCM schedules itself, ones staff pinned, or ones never seen on EWTN', () => {
    const p = planOffAir([
      show({ id: 1, name: 'Wake Up!', producedBy: 'ccm', hasAirtimes: true, lastOnEwtnAt: ago(60) }),
      show({ id: 2, name: 'Pinned', keepWhenOffAir: true, lastOnEwtnAt: ago(60) }),
      show({ id: 3, name: 'Partner show', producedBy: 'other' }),
    ], [entry('Other')], NOW)
    expect(p.hide).toEqual([])
  })

  it('starts the clock for a visible EWTN show that has no date yet', () => {
    const p = planOffAir([show({ id: 1, name: 'Old EWTN show' })], [entry('Other')], NOW)
    expect(p.startClock).toEqual([1])
    expect(p.hide).toEqual([])
  })

  it('restores a show it hid when the show is back on the schedule, but never one staff hid', () => {
    const p = planOffAir([
      show({ id: 1, name: 'Advent with EWTN', visible: false, offAirSince: ago(300), lastOnEwtnAt: ago(314) }),
      show({ id: 2, name: 'Staff hid this', visible: false }),
    ], [entry('Advent with EWTN'), entry('Staff hid this')], NOW)
    expect(p.restore).toEqual([1])
  })

  it('refuses a mass hide (a schedule or matching problem, not real cancellations)', () => {
    const shows = Array.from({ length: 8 }, (_, i) => show({ id: i + 1, name: `Show ${i + 1}`, lastOnEwtnAt: ago(30) }))
    const p = planOffAir(shows, [entry('Other')], NOW)
    expect(p.hide).toEqual([])
    expect(p.heldBack).toBe(8)
  })
})
