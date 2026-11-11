import { describe, expect, it } from 'vitest'
import { cleanEwtnRecent } from '@/lib/episodes/ewtnRecent'

describe('cleanEwtnRecent', () => {
  it('keeps only items with a string title and YYYY-MM-DD date, max 3', () => {
    const r = cleanEwtnRecent([
      { title: 'A', date: '2026-11-10' }, { title: 'B', date: 'Nov 9' }, { title: 5, date: '2026-11-09' },
      null, { title: 'C', date: '2026-13-45' }, { title: 'D', date: '2026-11-08' }, { title: 'E', date: '2026-11-07' }, { title: 'F', date: '2026-11-06' },
    ])
    expect(r.map((e) => e.title)).toEqual(['A', 'D', 'E'])
  })
  it('returns [] for non-arrays', () => { expect(cleanEwtnRecent(undefined)).toEqual([]) })
})
