import { describe, expect, it } from 'vitest'
import { planSlotMoves, type LegacySlot } from '@/lib/schedule/slotMoves'

const slot = (p: Partial<LegacySlot>): LegacySlot => ({ id: 1, title: 'Wake Up!', days: ['1', '2', '3', '4', '5'], start: '07:00', end: '08:00', market: 'both', live: true, video: true, pledgeSegment: false, ...p })
const shows = [{ id: 10, name: 'Wake Up!', slug: 'wake-up', aliases: [], airtimes: [] }, { id: 11, name: 'Called to Communion', slug: 'called-to-communion', aliases: [], airtimes: [] }]

describe('planSlotMoves', () => {
  it('a linked slot becomes an airtime on its show', () => {
    expect(planSlotMoves([slot({ show: 10 })], shows)).toEqual([{
      slotId: 1, title: 'Wake Up!', renamed: false, target: { kind: 'existing', showId: 10, showName: 'Wake Up!' },
      airtime: { days: ['1', '2', '3', '4', '5'], start: '07:00', end: '08:00', market: 'both', live: true, video: true, pledgeSegment: false, encore: false },
    }])
  })
  it('an unlinked slot matches a show by name, else plans a new show (hosts from the slot)', () => {
    const [byName, fresh] = planSlotMoves([slot({ id: 2, title: 'Called to Communion', live: false }), slot({ id: 3, title: 'Christ is the Answer', host: 'Fr. X', live: false })], shows)
    expect(byName.target).toEqual({ kind: 'existing', showId: 11, showName: 'Called to Communion' })
    expect(fresh.target).toEqual({ kind: 'new', name: 'Christ is the Answer', slug: 'christ-is-the-answer', hosts: 'Fr. X' })
  })
  it('two unlinked slots with the same title share one new show', () => {
    const moves = planSlotMoves([slot({ id: 4, title: 'Holy Hour', days: ['3'] }), slot({ id: 5, title: 'Holy Hour', days: ['5'] })], shows)
    expect(moves.map((m) => m.target)).toEqual([{ kind: 'new', name: 'Holy Hour', slug: 'holy-hour' }, { kind: 'new', name: 'Holy Hour', slug: 'holy-hour' }])
  })
  it('flags a slot whose title differs from its show name, and carries effective dates', () => {
    const [m] = planSlotMoves([slot({ show: 10, title: 'Wake Up! (Best of)', effectiveFrom: '2026-12-01T12:00:00.000Z' })], shows)
    expect(m.renamed).toBe(true)
    expect(m.airtime.effectiveFrom).toBe('2026-12-01T12:00:00.000Z')
  })
})
