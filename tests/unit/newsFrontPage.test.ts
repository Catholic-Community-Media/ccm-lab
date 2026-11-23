import { describe, expect, it } from 'vitest'
import { buildFrontPage } from '@/lib/news/frontPage'
import { isExemptPath } from '@/lib/labGate'
import type { NewsCard } from '@/lib/news/types'

const NOW = Date.parse('2026-11-18T18:00:00Z')
const sec = [{ id: 1, slug: 'from-ccm', name: 'From CCM', order: 0 }, { id: 2, slug: 'gulf-coast', name: 'Gulf Coast', order: 1 }, { id: 3, slug: 'baton-rouge', name: 'Baton Rouge', order: 2 }]
let n = 0
const card = (o: Partial<NewsCard>): NewsCard => ({ key: `w:${++n}`, kind: 'wire', title: `T${n}`, summary: '', href: 'https://x.org', external: true, image: null, imageAlt: '', source: 'X', sectionSlug: 'gulf-coast', sectionName: 'Gulf Coast', publishedAt: '2026-11-18T10:00:00Z', featured: false, topStoryUntil: null, storyType: null, reflection: null, tag: null, credit: null, ...o } as NewsCard)

describe('buildFrontPage', () => {
  it('a current Top story leads', () => {
    const top = card({ topStoryUntil: '2026-11-20T00:00:00Z', publishedAt: '2026-11-10T00:00:00Z' })
    expect(buildFrontPage([card({}), top], sec, NOW).lead).toBe(top)
  })
  it('an expired Top story does not; a CCM story from the last 7 days does', () => {
    const story = card({ kind: 'story', sectionSlug: 'from-ccm', publishedAt: '2026-11-15T00:00:00Z' })
    const fp = buildFrontPage([card({ topStoryUntil: '2026-11-17T00:00:00Z' }), card({ publishedAt: '2026-11-18T12:00:00Z' }), story], sec, NOW)
    expect(fp.lead).toBe(story)
  })
  it('then the newest Featured item, then the newest item', () => {
    const feat = card({ featured: true, publishedAt: '2026-11-17T00:00:00Z' })
    const newest = card({ publishedAt: '2026-11-18T17:00:00Z' })
    expect(buildFrontPage([feat, newest], sec, NOW).lead).toBe(feat)
    expect(buildFrontPage([newest], sec, NOW).lead).toBe(newest)
  })
  it('four secondary (featured first), rows skip used cards and empty sections', () => {
    const cards = Array.from({ length: 9 }, (_, i) => card({ publishedAt: `2026-11-18T0${i}:00:00Z`, featured: i === 0 }))
    const fp = buildFrontPage(cards, sec, NOW)
    expect(fp.secondary).toHaveLength(4)
    expect(fp.secondary[0].featured || fp.lead?.featured).toBe(true)
    const used = new Set([fp.lead!.key, ...fp.secondary.map((c) => c.key)])
    expect(fp.rows.map((r) => r.section.slug)).toEqual(['gulf-coast'])
    expect(fp.rows[0].cards.every((c) => !used.has(c.key))).toBe(true)
    expect(fp.rows[0].cards.length).toBeLessThanOrEqual(4)
  })
  it('a reflection is never the automatic lead (but can be Top story)', () => {
    const refl = card({ kind: 'story', storyType: 'reflection', sectionSlug: 'from-ccm', publishedAt: '2026-11-18T12:00:00Z' })
    const item = card({ publishedAt: '2026-11-18T11:00:00Z' })
    expect(buildFrontPage([refl, item], sec, NOW).lead).toBe(item)
    const top = { ...refl, key: 's:99', topStoryUntil: '2026-11-19T00:00:00Z' }
    expect(buildFrontPage([top, item], sec, NOW).lead).toBe(top)
  })
  it('nothing at all → no lead, no rows', () => expect(buildFrontPage([], sec, NOW)).toEqual({ lead: null, secondary: [], rows: [] }))
})

describe('lab gate', () => {
  it('RSS feeds are open to feed readers; the pages are not', () => {
    expect(isExemptPath('/news/feed.xml')).toBe(true)
    expect(isExemptPath('/reflections/feed.xml')).toBe(true)
    expect(isExemptPath('/news')).toBe(false)
  })
})
