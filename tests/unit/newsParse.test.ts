// Fixtures: real feeds saved 2026-11-19, trimmed to their first 3 items. First item of each:
// gulfpine   “Young adults, AI, migrants, racial justice and updated pro-life plan round out bishops’ meeting”
//            https://gulfpinecatholic.com/2026/11/19/young-adults-ai-migrants-…/?utm_source=rss… · image https://i0.wp.com/gulfpinecatholic.com/wp-content/uploads/2026/11/20261118T1250-USCCB-FALL26-1831224.jpg?resize=…
// ewtn       “Papal envoy to Holy Land: Gaza is ‘living tabernacle’ of Christ amid war” · image https://cdn1.ewtn.com/image/upload/images/gazafooddrop.jpg
// vatican    “Franciscan Month: US colleges promote initiatives of peace, care for creation” · media:content image on vaticannews.va
// churchlife “There's No Bargaining With Alcohol: Addiction and Self-Deception in Malcom Lowry's Under the Volcano” (Atom, no image)
// usccb      “U.S. Bishops Approve Designation of the Last Sunday in October as a Day of Prayer for Racial Justice and Reconciliation” (escaped HTML description, no image)
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseFeed } from '@/lib/news/parse'
import { decodeEntities, linkKey, titleKey, toPlain } from '@/lib/news/text'

const fx = (n: string) => readFileSync(`tests/fixtures/news/${n}.xml`, 'utf8')

describe('text helpers', () => {
  it('decodes named and numeric entities', () => {
    expect(decodeEntities('&#8216;One Tilma&#8217; &amp; &#x2014; &nbsp;x')).toBe('‘One Tilma’ & —  x')
  })
  it('turns HTML into trimmed plain text on a word boundary', () => {
    expect(toPlain('<p>Hello <b>big</b> world of news</p>', 15)).toBe('Hello big world…')
  })
  it('handles entity-escaped HTML', () => {
    expect(toPlain('&lt;p&gt;&lt;span&gt;WASHINGTON -&amp;nbsp;Bishops&lt;/span&gt;&lt;/p&gt;', 100)).toBe('WASHINGTON - Bishops')
  })
  it('normalizes links and titles for de-dupe', () => {
    expect(linkKey('https://www.Example.org/a/b/?utm_source=x#top')).toBe('example.org/a/b')
    expect(titleKey('  Pope Leo: “Hope” — today! ')).toBe('pope leo hope today')
  })
})

describe('parseFeed', () => {
  it('EWTN: summary and enclosure image', () => {
    const [e] = parseFeed(fx('ewtn'))
    expect(e.title).toBe('Papal envoy to Holy Land: Gaza is ‘living tabernacle’ of Christ amid war')
    expect(e.link).toMatch(/^https:\/\/www\.ewtnnews\.com\//)
    expect(e.image).toBe('https://cdn1.ewtn.com/image/upload/images/gazafooddrop.jpg')
    expect(e.summary.length).toBeGreaterThan(20)
    expect(e.summary).not.toMatch(/<|&#/)
    expect(e.categories.length).toBeGreaterThan(0)
  })
  it('Gulf Pine: image is the first <img> in content, categories kept', () => {
    const [e] = parseFeed(fx('gulfpine'))
    expect(e.image).toMatch(/^https:\/\/i0\.wp\.com\/gulfpinecatholic\.com\/wp-content\/uploads\/2026\/11\/20261118T1250-USCCB-FALL26-1831224\.jpg/)
    expect(e.categories).toEqual(expect.arrayContaining(['Headlines']))
    expect(e.title).toBe('Young adults, AI, migrants, racial justice and updated pro-life plan round out bishops’ meeting')
  })
  it('Vatican News: media:content image', () => {
    const [e] = parseFeed(fx('vatican'))
    expect(e.title).toBe('Franciscan Month: US colleges promote initiatives of peace, care for creation')
    expect(e.image).toMatch(/^https:\/\/www\.vaticannews\.va\//)
  })
  it('Church Life Journal: Atom entries with link href and summary', () => {
    const [e] = parseFeed(fx('churchlife'))
    expect(e.link).toMatch(/^https:\/\/churchlifejournal\.nd\.edu\//)
    expect(e.title).toBe("There's No Bargaining With Alcohol: Addiction and Self-Deception in Malcom Lowry's Under the Volcano")
    expect(e.summary.length).toBeGreaterThan(3)
  })
  it('USCCB: no image → null; escaped HTML description becomes plain text', () => {
    const [e] = parseFeed(fx('usccb'))
    expect(e.image).toBeNull()
    expect(e.summary).toMatch(/^WASHINGTON - Bishop Daniel E\. Garcia/)
    expect(e.summary).not.toMatch(/<|&nbsp;/)
  })
  it('garbage and non-https links are skipped', () => {
    expect(parseFeed('not xml')).toEqual([])
    expect(parseFeed('<rss><channel><item><title>x</title><link>http://a.org/x</link><pubDate>Wed, 18 Nov 2026 10:00:00 GMT</pubDate></item></channel></rss>')).toEqual([])
  })
})
