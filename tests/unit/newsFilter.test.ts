import { describe, expect, it } from 'vitest'
import { passesFilter, planNew, splitList } from '@/lib/news/filter'
import type { FeedEntry } from '@/lib/news/parse'

const e = (o: Partial<FeedEntry>): FeedEntry => ({ guid: 'g1', link: 'https://a.org/1', title: 'Story one', summary: 'About things', image: null, categories: ['Local'], publishedAt: '2026-11-18T10:00:00.000Z', ...o })
const none = { includeCategories: [], excludeCategories: [], includeKeywords: [], excludeKeywords: [] }

describe('filters', () => {
  it('splits comma lists', () => expect(splitList(' Local, Headlines ,,')).toEqual(['Local', 'Headlines']))
  it('include categories (case-insensitive), then exclude', () => {
    const f = { ...none, includeCategories: ['local', 'headlines'] }
    expect(passesFilter(e({ categories: ['Local'] }), f)).toBe(true)
    expect(passesFilter(e({ categories: ['School News'] }), f)).toBe(false)
    expect(passesFilter(e({ categories: ['Local', 'School News'] }), { ...f, excludeCategories: ['school news'] })).toBe(false)
  })
  it('keywords match title or summary', () => {
    expect(passesFilter(e({ title: 'CYO football final' }), { ...none, excludeKeywords: ['football'] })).toBe(false)
    expect(passesFilter(e({ summary: 'A novena for peace' }), { ...none, includeKeywords: ['novena'] })).toBe(true)
  })
})

describe('planNew (de-dupe)', () => {
  const existing = [{ guid: 'g1', feedId: 1, linkKey: 'a.org/1', titleKey: 'story one', publishedAt: '2026-11-18T10:00:00.000Z' }]
  it('same feed + guid is old', () => expect(planNew([e({})], 1, existing)).toEqual([]))
  it('same link from another feed is a duplicate', () => expect(planNew([e({ guid: 'x', link: 'https://www.a.org/1/?utm_source=f' })], 2, existing)).toEqual([]))
  it('same title within 48 h is a duplicate; after 48 h it is new', () => {
    expect(planNew([e({ guid: 'y', link: 'https://b.org/2', title: 'Story One!', publishedAt: '2026-11-19T09:00:00.000Z' })], 2, existing)).toEqual([])
    expect(planNew([e({ guid: 'z', link: 'https://b.org/3', title: 'Story one', publishedAt: '2026-11-21T11:00:00.000Z' })], 2, existing)).toHaveLength(1)
  })
  it('duplicates inside one batch keep the first', () => {
    expect(planNew([e({ guid: 'a', link: 'https://c.org/1' }), e({ guid: 'b', link: 'https://c.org/1' })], 3, [])).toHaveLength(1)
  })
})
