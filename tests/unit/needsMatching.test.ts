import { describe, expect, it } from 'vitest'
import { needsMatching } from '@/lib/schedule/needsMatching'

const e = (title: string) => ({ start: '2026-11-09T00:00:00Z', end: '2026-11-09T01:00:00Z', title })

describe('needsMatching', () => {
  it('lists distinct unmatched EWTN titles by frequency', () => {
    const r = needsMatching([e('Holy Rosary'), e('Holy Rosary'), e('Daily Mass'), e('Take 2 w/Jerry & Debbie')], [{ slug: 't2', name: 'Take 2 with Jerry & Debbie', aliases: [], visible: true }])
    expect(r).toEqual([{ title: 'Holy Rosary', count: 2 }, { title: 'Daily Mass', count: 1 }])
  })
})
