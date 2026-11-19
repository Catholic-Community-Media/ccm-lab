import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload, type Payload, type Where } from 'payload'
import config from '@payload-config'
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import { buildFrontPage, type Section } from './frontPage'
import { CCM_SECTION_SLUG, NEWS_TAG, type NewsCard } from './types'

const CACHE = { tags: [NEWS_TAG], revalidate: 600 } // revalidate also catches a publishAt going live
const PER_PAGE = 24
type Img = { url?: string | null; alt?: string | null; width?: number | null; height?: number | null } | number | null | undefined
type FeedRow = { id: number; name: string; fallbackImage?: Img }
type WireRow = { id: number; feed: number; section: number; title: string; summary?: string | null; link: string; image?: string | null; publishedAt: string; featured?: boolean | null; topStoryUntil?: string | null }
type StoryRow = { id: number; headline: string; summary?: string | null; slug: string; image?: Img; publishAt?: string | null; createdAt: string; featured?: boolean | null; topStoryUntil?: string | null }

const urlOf = (i: Img) => (i && typeof i === 'object' ? i.url ?? null : null)
const wireVisible: Where = { hidden: { not_equals: true } }

async function lookups(payload: Payload) {
  const [sections, feeds] = await Promise.all([
    payload.find({ collection: 'newsSections', sort: 'order', limit: 100, depth: 0, overrideAccess: true }),
    payload.find({ collection: 'newsFeeds', limit: 200, depth: 1, overrideAccess: true, select: { name: true, fallbackImage: true } }),
  ])
  const secs = (sections.docs as unknown as Section[]).map((s) => ({ id: s.id, slug: s.slug, name: s.name, order: s.order ?? 0 }))
  return { sections: secs, byId: new Map(secs.map((s) => [s.id, s])), feeds: new Map((feeds.docs as unknown as FeedRow[]).map((f) => [f.id, f])), ccm: secs.find((s) => s.slug === CCM_SECTION_SLUG) }
}
type Lookups = Awaited<ReturnType<typeof lookups>>

function wireCard(d: WireRow, l: Lookups): NewsCard {
  const feed = l.feeds.get(d.feed)
  const sec = l.byId.get(d.section)
  return {
    key: `w:${d.id}`, kind: 'wire', title: d.title, summary: d.summary ?? '', href: d.link, external: true,
    image: d.image || urlOf(feed?.fallbackImage) || null, imageAlt: '', source: feed?.name ?? '',
    sectionSlug: sec?.slug ?? '', sectionName: sec?.name ?? '', publishedAt: d.publishedAt, featured: !!d.featured, topStoryUntil: d.topStoryUntil ?? null,
  }
}
function storyCard(d: StoryRow, l: Lookups): NewsCard {
  const img = d.image && typeof d.image === 'object' ? d.image : null
  return {
    key: `s:${d.id}`, kind: 'story', title: d.headline, summary: d.summary ?? '', href: `/news/${d.slug}`, external: false,
    image: img?.url ?? null, imageAlt: img?.alt || '', source: 'Catholic Community Media',
    sectionSlug: CCM_SECTION_SLUG, sectionName: l.ccm?.name ?? 'From CCM', publishedAt: d.publishAt ?? d.createdAt, featured: !!d.featured, topStoryUntil: d.topStoryUntil ?? null,
  }
}

/** Published and live stories only: no user + overrideAccess false applies the collection's public read rule. */
const findStories = async (payload: Payload, where: Where | undefined, limit: number, page = 1) =>
  payload.find({ collection: 'newsStories', where, sort: '-publishAt', limit, page, depth: 1, overrideAccess: false })
const findWire = async (payload: Payload, where: Where, limit: number, page = 1) =>
  payload.find({ collection: 'wireItems', where: { and: [wireVisible, where] }, sort: '-publishedAt', limit, page, depth: 0, overrideAccess: true })

export const getFrontPage = unstable_cache(async () => {
  const payload = await getPayload({ config })
  const [l, wire, stories] = await Promise.all([lookups(payload), findWire(payload, {}, 150), findStories(payload, undefined, 30)])
  const cards = [...(wire.docs as unknown as WireRow[]).map((d) => wireCard(d, l)), ...(stories.docs as unknown as StoryRow[]).map((d) => storyCard(d, l))]
  return buildFrontPage(cards, l.sections, Date.now())
}, ['news-front-v1'], CACHE)

export const getSectionPage = unstable_cache(async (slug: string, page: number) => {
  const payload = await getPayload({ config })
  const l = await lookups(payload)
  const section = l.sections.find((s) => s.slug === slug)
  if (!section) return null
  const p = Math.max(1, Math.floor(page) || 1)
  const res = slug === CCM_SECTION_SLUG ? await findStories(payload, undefined, PER_PAGE, p) : await findWire(payload, { section: { equals: section.id } }, PER_PAGE, p)
  const cards = slug === CCM_SECTION_SLUG ? (res.docs as unknown as StoryRow[]).map((d) => storyCard(d, l)) : (res.docs as unknown as WireRow[]).map((d) => wireCard(d, l))
  return { section, cards, page: p, totalPages: res.totalPages }
}, ['news-section-v1'], CACHE)

export type StoryPage = {
  id: number; headline: string; summary: string; slug: string; bodyHtml: string; byline: string; publishedAt: string
  image: { url: string; alt: string; width: number | null; height: number | null } | null
  basedOn: { title: string; link: string; source: string } | null
}
export const getStory = unstable_cache(async (slug: string): Promise<StoryPage | null> => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'newsStories', where: { slug: { equals: slug } }, limit: 1, depth: 2, overrideAccess: false })
  const d = res.docs[0] as unknown as (StoryRow & { body?: unknown; byline?: string | null; author?: { name?: string | null } | number | null; basedOn?: { title: string; link: string; feed?: { name?: string } | number } | number | null }) | undefined
  if (!d) return null
  const img = d.image && typeof d.image === 'object' && d.image.url ? d.image : null
  const based = d.basedOn && typeof d.basedOn === 'object' ? d.basedOn : null
  const author = d.author && typeof d.author === 'object' ? d.author.name ?? '' : ''
  return {
    id: d.id, headline: d.headline, summary: d.summary ?? '', slug: d.slug, publishedAt: d.publishAt ?? d.createdAt,
    bodyHtml: d.body && typeof d.body === 'object' && 'root' in (d.body as object) ? convertLexicalToHTML({ data: d.body as never }) : '',
    byline: d.byline?.trim() || author,
    image: img ? { url: img.url!, alt: img.alt ?? '', width: img.width ?? null, height: img.height ?? null } : null,
    basedOn: based ? { title: based.title, link: based.link, source: typeof based.feed === 'object' ? based.feed?.name ?? '' : '' } : null,
  }
}, ['news-story-v1'], CACHE)

/** For Home and the Latest news module: a current Top story first, then newest. Empty `sections` = all. */
export const getLatest = unstable_cache(async (count: number, sectionSlugs: string[] | null): Promise<NewsCard[]> => {
  const payload = await getPayload({ config })
  const n = Math.min(Math.max(Math.floor(count) || 4, 1), 12)
  const l = await lookups(payload)
  const want = sectionSlugs?.length ? new Set(sectionSlugs) : null
  const ids = want ? l.sections.filter((s) => want.has(s.slug)).map((s) => s.id) : null
  const withStories = !want || want.has(CCM_SECTION_SLUG)
  const [wire, stories] = await Promise.all([
    ids && !ids.length ? null : findWire(payload, ids ? { section: { in: ids } } : {}, n + 4),
    withStories ? findStories(payload, undefined, n) : null,
  ])
  const now = Date.now()
  const cards = [...((wire?.docs ?? []) as unknown as WireRow[]).map((d) => wireCard(d, l)), ...((stories?.docs ?? []) as unknown as StoryRow[]).map((d) => storyCard(d, l))]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
  const top = cards.filter((c) => c.topStoryUntil && Date.parse(c.topStoryUntil) > now).sort((a, b) => b.topStoryUntil!.localeCompare(a.topStoryUntil!))[0]
  return (top ? [top, ...cards.filter((c) => c !== top)] : cards).slice(0, n)
}, ['news-latest-v1'], CACHE)

/** The newest published CCM stories, for /news/feed.xml. */
export const getFeedStories = unstable_cache(async () => {
  const payload = await getPayload({ config })
  const res = await findStories(payload, undefined, 20)
  return (res.docs as unknown as StoryRow[]).map((d) => ({ title: d.headline, summary: d.summary ?? '', path: `/news/${d.slug}`, publishedAt: d.publishAt ?? d.createdAt }))
}, ['news-feed-v1'], CACHE)
