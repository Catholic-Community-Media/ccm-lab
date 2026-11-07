import { describe, expect, it } from 'vitest'
import { planEpisodeWrites } from '@/lib/episodes/plan'

const ep = (guid: string, title = guid) => ({ guid, title, publishedAt: '2026-11-06T14:04:00.000Z', audioUrl: `https://a/${guid}.mp3`, durationSec: 60 })

describe('planEpisodeWrites', () => {
  it('creates new guids, updates changed ones, leaves unchanged ones alone', () => {
    const existing = [
      { id: 1, guid: 'a', title: 'a', audioUrl: 'https://a/a.mp3', durationSec: 60 },
      { id: 2, guid: 'b', title: 'old title', audioUrl: 'https://a/b.mp3', durationSec: 60 },
    ]
    const w = planEpisodeWrites(existing, [ep('a'), ep('b', 'new title'), ep('c')])
    expect(w.create.map((e) => e.guid)).toEqual(['c'])
    expect(w.update).toEqual([{ id: 2, data: ep('b', 'new title') }])
  })
  it('collapses duplicate guids within one feed (first wins)', () => {
    const w = planEpisodeWrites([], [ep('a', 'first'), ep('a', 'second')])
    expect(w.create).toEqual([ep('a', 'first')])
  })
})
