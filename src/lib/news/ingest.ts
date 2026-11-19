import type { Payload } from 'payload'
import { safeRevalidateTag } from '@/lib/revalidate'
import { passesFilter, planNew, splitList, type Existing } from './filter'
import { parseFeed } from './parse'
import { linkKey, titleKey } from './text'
import { NEWS_TAG, RETENTION_DAYS } from './types'

const UA = 'CCM-Lab/1.0 (+https://catholiccommunityradio.org)'
type Fetcher = (url: string, init: RequestInit) => Promise<Response>
export type FetchResult = { status: 'ok'; xml: string; etag: string | null; lastModified: string | null } | { status: 'unchanged' } | { status: 'error'; error: string }

/** One feed request: 15 s timeout, our user agent, conditional headers. Never throws; never tries to get past bot protection. */
export async function fetchFeed(url: string, prev: { etag?: string | null; lastModified?: string | null }, fetcher: Fetcher = fetch): Promise<FetchResult> {
  try {
    const headers: Record<string, string> = { 'user-agent': UA, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.1' }
    if (prev.etag) headers['if-none-match'] = prev.etag
    if (prev.lastModified) headers['if-modified-since'] = prev.lastModified
    const r = await fetcher(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(15_000) })
    if (r.status === 304) return { status: 'unchanged' }
    const body = await r.text()
    if (!r.ok) return { status: 'error', error: `HTTP ${r.status}${/challenge-platform|Just a moment/i.test(body) ? ' (blocked)' : ''}` }
    if (!/^\s*(<\?xml|<rss|<feed)/i.test(body)) return { status: 'error', error: 'not a feed' }
    return { status: 'ok', xml: body, etag: r.headers.get('etag'), lastModified: r.headers.get('last-modified') }
  } catch (e) {
    const msg = (e as Error)?.name === 'TimeoutError' ? 'timed out' : String((e as Error)?.message ?? e)
    return { status: 'error', error: msg.slice(0, 200) }
  }
}

type FeedDoc = { id: number; url: string; section: number | { id: number }; includeCategories?: string | null; excludeCategories?: string | null; includeKeywords?: string | null; excludeKeywords?: string | null; etag?: string | null; lastModified?: string | null }
const idOf = (v: number | { id: number }) => (typeof v === 'object' ? v.id : v)

/**
 * Fetch every enabled feed (in parallel, so the slowest feed sets the time, not the sum), add new wire items, then drop items older
 * than 60 days unless a story uses them or they're a current Top story. A failing feed is recorded on the feed and never fails the run.
 */
export async function runNews(payload: Payload, now = Date.now(), fetcher: Fetcher = fetch) {
  const feeds = (await payload.find({ collection: 'newsFeeds', where: { enabled: { equals: true } }, limit: 100, depth: 0, overrideAccess: true })).docs as unknown as FeedDoc[]
  const since = new Date(now - RETENTION_DAYS * 86_400_000).toISOString()
  const recent = (await payload.find({ collection: 'wireItems', where: { publishedAt: { greater_than: since } }, limit: 5000, depth: 0, overrideAccess: true, pagination: false,
    select: { guid: true, feed: true, linkKey: true, titleKey: true, publishedAt: true } })).docs as unknown as { guid: string; feed: number; linkKey: string; titleKey?: string | null; publishedAt: string }[]
  const existing: Existing[] = recent.map((d) => ({ guid: d.guid, feedId: d.feed, linkKey: d.linkKey, titleKey: d.titleKey ?? '', publishedAt: d.publishedAt }))
  const results = await Promise.all(feeds.map((f) => fetchFeed(f.url, f, fetcher)))
  const at = new Date(now).toISOString()
  let added = 0
  let failed = 0
  for (const [i, f] of feeds.entries()) {
    const r = results[i]
    try {
      if (r.status === 'error') {
        failed++
        await payload.update({ collection: 'newsFeeds', id: f.id, data: { lastCheckedAt: at, lastError: r.error }, overrideAccess: true })
        continue
      }
      let count = 0
      if (r.status === 'ok') {
        const filter = { includeCategories: splitList(f.includeCategories), excludeCategories: splitList(f.excludeCategories), includeKeywords: splitList(f.includeKeywords), excludeKeywords: splitList(f.excludeKeywords) }
        const fresh = planNew(parseFeed(r.xml).filter((e) => passesFilter(e, filter) && e.publishedAt > since), f.id, existing)
        for (const e of fresh) {
          const keys = { linkKey: linkKey(e.link), titleKey: titleKey(e.title) }
          await payload.create({ collection: 'wireItems', overrideAccess: true, depth: 0,
            data: { feed: f.id, section: idOf(f.section), guid: e.guid, link: e.link, ...keys, title: e.title, summary: e.summary, image: e.image, category: e.categories[0] ?? '', publishedAt: e.publishedAt } })
          existing.push({ guid: e.guid, feedId: f.id, ...keys, publishedAt: e.publishedAt })
          count++
        }
      }
      added += count
      await payload.update({ collection: 'newsFeeds', id: f.id, overrideAccess: true,
        data: { lastCheckedAt: at, lastSuccessAt: at, lastError: null, lastCount: count, ...(r.status === 'ok' ? { etag: r.etag, lastModified: r.lastModified } : {}) } })
    } catch (e) {
      failed++
      payload.logger.error({ err: String((e as Error)?.message ?? e), feed: f.url }, 'news feed failed')
      try { await payload.update({ collection: 'newsFeeds', id: f.id, data: { lastCheckedAt: at, lastError: String((e as Error)?.message ?? e).slice(0, 200) }, overrideAccess: true }) } catch { /* recorded in the log */ }
    }
  }
  const old = await payload.delete({ collection: 'wireItems', overrideAccess: true, depth: 0, where: { and: [
    { publishedAt: { less_than: since } }, { usedBy: { exists: false } },
    { or: [{ topStoryUntil: { exists: false } }, { topStoryUntil: { less_than: at } }] },
  ] } })
  const deleted = old.docs.length
  if (added || deleted) safeRevalidateTag(NEWS_TAG)
  return { feeds: feeds.length, added, failed, deleted }
}
