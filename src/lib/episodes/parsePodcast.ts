import { XMLParser } from 'fast-xml-parser'
import type { ParsedEpisode, ParsedFeed } from './types'

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (name) => name === 'item',
})

const text = (v: unknown): string => {
  if (v == null) return ''
  if (typeof v === 'object') return text((v as Record<string, unknown>)['#text'])
  return String(v).trim()
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' }
export function plainText(html: string, max = 600): string {
  const s = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .replace(/\s+/g, ' ')
    .trim()
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s
}

export function parseDuration(raw: unknown): number | undefined {
  const s = text(raw)
  if (!s) return undefined
  if (/^\d+$/.test(s)) return Number(s)
  if (!/^\d+(:\d{1,2}){1,2}$/.test(s)) return undefined
  return s.split(':').reduce((acc, part) => acc * 60 + Number(part), 0)
}

export function parsePodcastRss(xml: string): ParsedFeed {
  let doc: any
  try {
    doc = parser.parse(xml)
  } catch {
    return { title: '', episodes: [] }
  }
  const channel = doc?.rss?.channel
  if (!channel) return { title: '', episodes: [] }
  const artworkUrl = channel['itunes:image']?.['@_href'] || text(channel.image?.url) || undefined
  const episodes: ParsedEpisode[] = []
  for (const item of channel.item ?? []) {
    const audioUrl = item.enclosure?.['@_url']
    const guid = text(item.guid) || audioUrl
    const published = new Date(text(item.pubDate))
    if (!audioUrl || !/^https:\/\//i.test(audioUrl) || !guid || Number.isNaN(published.getTime())) continue
    const summary = plainText(text(item.description) || text(item['itunes:summary']))
    episodes.push({
      guid,
      title: text(item.title) || text(item['itunes:title']),
      publishedAt: published.toISOString(),
      audioUrl,
      durationSec: parseDuration(item['itunes:duration']),
      artworkUrl: item['itunes:image']?.['@_href'] || artworkUrl,
      summary: summary || undefined,
      link: text(item.link) || undefined,
    })
  }
  return { title: text(channel.title), artworkUrl, episodes }
}
