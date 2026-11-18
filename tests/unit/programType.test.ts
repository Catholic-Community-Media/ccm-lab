import { describe, expect, it } from 'vitest'
import { classifySegment, PROGRAM_TYPE_KEY, PROGRAM_TYPES, showType } from '@/lib/schedule/programType'
import type { LocalSlot, Segment, ShowRef } from '@/lib/schedule/types'

const shows: ShowRef[] = [
  { slug: 'wake-up', name: 'Wake Up!', aliases: [], visible: true, kind: 'local' },
  { slug: 'kresta', name: 'Kresta in the Afternoon', aliases: [], visible: true, kind: 'national', networkSlug: 'ave-maria-radio' },
  { slug: 'called', name: 'Called to Communion', aliases: [], visible: true, kind: 'national', networkSlug: 'ewtn' },
  { slug: 'hidden-ewtn', name: 'Hidden EWTN show', aliases: [], visible: false, kind: 'national' },
]
const slot = (id: string, showSlug?: string): LocalSlot => ({ id, title: 'T', showSlug, days: [1], start: '07:00', end: '08:00', market: 'both', live: false, video: false, pledgeSegment: false })
const slots = [slot('1', 'wake-up'), slot('2', 'kresta'), slot('3', 'called'), slot('4'), slot('5', 'hidden-ewtn')]
const seg = (p: Partial<Segment>): Segment => ({ start: 0, end: 1, title: 'T', source: 'local', video: false, pledgeSegment: false, ...p })

describe('program types (spec §2)', () => {
  it('EWTN import entries are EWTN', () => {
    expect(classifySegment(seg({ source: 'ewtn' }), slots, shows)).toBe('ewtn')
  })
  it('a weekly slot whose show is local, or that has no show, is a local program', () => {
    expect(classifySegment(seg({ refId: '1' }), slots, shows)).toBe('local')
    expect(classifySegment(seg({ refId: '4' }), slots, shows)).toBe('local')
  })
  it('a weekly slot whose show is national with a network other than EWTN is a partner program', () => {
    expect(classifySegment(seg({ refId: '2' }), slots, shows)).toBe('partner')
  })
  it('a weekly slot whose show is national on EWTN (or with no network, which means EWTN) is EWTN', () => {
    expect(classifySegment(seg({ refId: '3' }), slots, shows)).toBe('ewtn')
    // The segment hides a non-visible show's slug; the slot still knows it.
    expect(classifySegment(seg({ refId: '5', showSlug: undefined }), slots, shows)).toBe('ewtn')
  })
  it('an unknown slot falls back to the segment’s show, then to local', () => {
    expect(classifySegment(seg({ refId: 'gone', showSlug: 'kresta' }), slots, shows)).toBe('partner')
    expect(classifySegment(seg({ refId: 'gone' }), slots, shows)).toBe('local')
  })
  it('showType: no show or a show without kind is local', () => {
    expect(showType(undefined)).toBe('local')
    expect(showType({ slug: 'x', name: 'X', aliases: [], visible: true })).toBe('local')
  })
  it('the key lists the three types in order', () => {
    expect(PROGRAM_TYPES.map((t) => PROGRAM_TYPE_KEY[t])).toEqual(['Local programs', 'From our partner networks', 'EWTN'])
  })
})
