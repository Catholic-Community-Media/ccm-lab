import { describe, expect, it } from 'vitest'
import { defaultReflectionTitle, longDate, reflectionPath, usccbReadingsUrl } from '@/lib/news/reflection'

describe('reflections', () => {
  it('default title from the reflection date', () => expect(defaultReflectionTitle('2026-02-28')).toBe('Gospel Reflection for Feb 28, 2026'))
  it('USCCB daily readings link (MMDDYY)', () => {
    expect(usccbReadingsUrl('2026-02-28')).toBe('https://bible.usccb.org/bible/readings/022826.cfm')
    expect(usccbReadingsUrl('2027-12-05')).toBe('https://bible.usccb.org/bible/readings/120527.cfm')
  })
  it('long date and address', () => {
    expect(longDate('2026-02-28')).toBe('Saturday, February 28, 2026')
    expect(reflectionPath('2026-02-28')).toBe('/reflections/2026-02-28')
  })
})

describe('reflection addresses', async () => {
  const { isYmd } = await import('@/lib/news/reflection')
  const { rssXml } = await import('@/lib/news/rss')
  it('only real days are reflection addresses', () => {
    expect(isYmd('2026-02-28')).toBe(true)
    expect(isYmd('2026-02-30')).toBe(false)
    expect(isYmd('feed.xml')).toBe(false)
  })
  it('RSS escapes text', () => {
    const x = rssXml({ site: 'https://x.org', title: 'A & B', path: '/r', description: 'd', items: [{ title: '<Hope>', summary: 'Q&A', path: '/r/1', publishedAt: '2026-11-18T10:00:00Z' }] })
    expect(x).toContain('<title>&lt;Hope&gt;</title>')
    expect(x).toContain('<description>Q&amp;A</description>')
    expect(x).toContain('<link>https://x.org/r/1</link>')
  })
})

describe('reflection date tile', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { createElement } = await import('react')
  const { ReflectionTile } = await import('@/components/news/ReflectionTile')
  it('shows the liturgical day in its color when known', () => {
    const html = renderToStaticMarkup(createElement(ReflectionTile, { ymd: '2026-11-22', citation: 'Mt 25:31-46', lit: { name: 'Our Lord Jesus Christ, King of the Universe', color: 'white' } }))
    expect(html).toContain('reflection-tile__lit')
    expect(html).toContain('King of the Universe')
    expect(html).toContain('--season-accent:#ffbd00')
    expect(renderToStaticMarkup(createElement(ReflectionTile, { ymd: '2026-11-22', citation: '' }))).not.toContain('reflection-tile__lit')
  })
})
