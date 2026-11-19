import type { FeedEntry } from './parse'
import { linkKey, titleKey } from './text'

export type FeedFilter = { includeCategories: string[]; excludeCategories: string[]; includeKeywords: string[]; excludeKeywords: string[] }
export type Existing = { guid: string; feedId: number; linkKey: string; titleKey: string; publishedAt: string }
export const splitList = (v?: string | null) => (v ?? '').split(',').map((s) => s.trim()).filter(Boolean)

export function passesFilter(e: FeedEntry, f: FeedFilter): boolean {
  const cats = e.categories.map((c) => c.toLowerCase())
  const has = (list: string[]) => list.some((c) => cats.includes(c.toLowerCase()))
  if (f.includeCategories.length && !has(f.includeCategories)) return false
  if (f.excludeCategories.length && has(f.excludeCategories)) return false
  const text = `${e.title} ${e.summary}`.toLowerCase()
  if (f.includeKeywords.length && !f.includeKeywords.some((k) => text.includes(k.toLowerCase()))) return false
  if (f.excludeKeywords.some((k) => text.includes(k.toLowerCase()))) return false
  return true
}

const H48 = 48 * 3_600_000
/** New entries only: drops the same feed+guid, the same link from any feed, and the same title within 48 h from any feed. */
export function planNew(entries: FeedEntry[], feedId: number, existing: Existing[]): FeedEntry[] {
  const seen = [...existing]
  const out: FeedEntry[] = []
  for (const e of entries) {
    const lk = linkKey(e.link)
    const tk = titleKey(e.title)
    const t = Date.parse(e.publishedAt)
    const dup = seen.some((x) => (x.feedId === feedId && x.guid === e.guid) || x.linkKey === lk || (tk && x.titleKey === tk && Math.abs(Date.parse(x.publishedAt) - t) <= H48))
    if (dup) continue
    out.push(e)
    seen.push({ guid: e.guid, feedId, linkKey: lk, titleKey: tk, publishedAt: e.publishedAt })
  }
  return out
}
