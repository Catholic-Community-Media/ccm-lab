import { XMLParser } from 'fast-xml-parser'
import { LIMITS } from './types'
import { decodeEntities, httpsUrl, toPlain } from './text'

export type FeedEntry = { guid: string; link: string; title: string; summary: string; image: string | null; categories: string[]; publishedAt: string }
type Node = Record<string, unknown>

const ARRAYS = ['item', 'entry', 'category', 'media:content', 'media:thumbnail', 'link', 'enclosure']
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', processEntities: false, htmlEntities: false, isArray: (n) => ARRAYS.includes(n) })
const txt = (v: unknown): string => {
  if (v == null) return ''
  if (Array.isArray(v)) return txt(v[0])
  if (typeof v === 'object') return txt((v as Node)['#text'] ?? (v as Node)['@_term'] ?? '')
  return String(v)
}
const isImage = (m: Node) => (!m['@_type'] && !m['@_medium'] ? /\.(jpe?g|png|webp|gif)(\?|$)/i.test(String(m['@_url'] ?? '')) : String(m['@_medium'] ?? m['@_type'] ?? '').startsWith('image'))
const IMG = /<img\s[^>]*?\bsrc=["']([^"']+)["']/i
/** The first <img> in the markup; escaped markup (`&lt;img …`) is decoded only when there's no real tag. */
const firstImg = (html: string) => httpsUrl(decodeEntities((html.match(IMG) ?? decodeEntities(html).match(IMG))?.[1] ?? ''))
const attrUrl = (n: Node | undefined) => httpsUrl(decodeEntities(String(n?.['@_url'] ?? '')))

function imageOf(it: Node, html: string): string | null {
  const mc = (it['media:content'] as Node[] | undefined)?.find(isImage)
  const mt = (it['media:thumbnail'] as Node[] | undefined)?.[0]
  const enc = (it.enclosure as Node[] | undefined)?.find((e) => String(e['@_type'] ?? '').startsWith('image'))
  return attrUrl(mc) ?? attrUrl(mt) ?? attrUrl(enc) ?? firstImg(html)
}
function dateOf(...vs: unknown[]): string | null {
  for (const v of vs) { const s = txt(v).trim(); if (!s) continue; const d = new Date(s); if (!Number.isNaN(d.getTime())) return d.toISOString() }
  return null
}
const unwrap = (s: string) => s.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1')
const clean = (s: string, max: number) => toPlain(unwrap(s), max)

/** RSS 2.0 (`rss.channel.item`) or Atom (`feed.entry`) → entries. Entries without an https link or a valid date are skipped. */
export function parseFeed(xml: string): FeedEntry[] {
  let doc: Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  try { doc = parser.parse(xml) } catch { return [] }
  if (!doc || typeof doc !== 'object') return []
  const out: FeedEntry[] = []
  for (const it of (doc.rss?.channel?.item ?? []) as Node[]) {
    const link = httpsUrl(decodeEntities(unwrap(txt(it.link)).trim()))
    const publishedAt = dateOf(it.pubDate, it['dc:date'])
    if (!link || !publishedAt) continue
    const html = unwrap(txt(it['content:encoded']))
    const desc = unwrap(txt(it.description))
    out.push({
      guid: unwrap(txt(it.guid)).trim() || link, link, publishedAt,
      title: clean(txt(it.title), LIMITS.title),
      summary: clean(desc || txt(it['media:description']) || html, LIMITS.summary),
      image: imageOf(it, html || desc),
      categories: ((it.category as unknown[]) ?? []).map((c) => decodeEntities(unwrap(txt(c))).trim()).filter(Boolean),
    })
  }
  for (const it of (doc.feed?.entry ?? []) as Node[]) {
    const links = (it.link ?? []) as Node[]
    const alt = links.find((l) => !l['@_rel'] || l['@_rel'] === 'alternate') ?? links[0]
    const link = httpsUrl(decodeEntities(String(alt?.['@_href'] ?? '')))
    const publishedAt = dateOf(it.published, it.updated)
    if (!link || !publishedAt) continue
    const html = unwrap(txt(it.content))
    out.push({
      guid: txt(it.id).trim() || link, link, publishedAt,
      title: clean(txt(it.title), LIMITS.title),
      summary: clean(txt(it.summary) || html, LIMITS.summary),
      image: imageOf(it, html),
      categories: ((it.category as unknown[]) ?? []).map((c) => decodeEntities(txt(c)).trim()).filter(Boolean),
    })
  }
  return out
}
