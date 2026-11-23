import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload, type Payload, type Where } from 'payload'
import config from '@payload-config'
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import { litDayIfLoaded, warmLiturgy } from '@/lib/liturgy/romcal'
import type { LitColor } from '@/lib/liturgy/types'
import { buildFrontPage, type Section } from './frontPage'
import { reflectionPath, ymdOfStored } from './reflection'
import { toGraphicsSettings, type GraphicsSettings } from '@/lib/photos/graphicsSettings'
import { storyPhotoInfo, wireImageOf, type StoryPhotoInfo } from './photoInfo'
import { toPlain } from './text'
import { CCM_SECTION_SLUG, NEWS_TAG, type NewsCard } from './types'

const CACHE = { tags: [NEWS_TAG], revalidate: 600 } // revalidate also catches a publishAt going live
const PER_PAGE = 24
type Img = { url?: string | null; alt?: string | null; width?: number | null; height?: number | null } | number | null | undefined
type FeedRow = { id: number; name: string; fallbackImage?: Img }
type WireRow = { id: number; feed: number; section: number; title: string; summary?: string | null; link: string; image?: string | null; publishedAt: string; featured?: boolean | null; topStoryUntil?: string | null }
type StoryRow = { id: number; headline: string; summary?: string | null; slug: string; image?: Img; publishAt?: string | null; createdAt: string; updatedAt: string; photoShapes?: unknown; featured?: boolean | null; topStoryUntil?: string | null
  type?: 'news' | 'reflection' | null; reflectionDate?: string | null; citation?: string | null; body?: unknown }

/** Plain text of a Lexical body (for reflection cards without a summary). */
function lexicalText(body: unknown): string {
  const out: string[] = []
  const walk = (n: unknown) => {
    if (!n || typeof n !== 'object') return
    const node = n as { text?: unknown; children?: unknown[]; type?: string }
    if (typeof node.text === 'string') out.push(node.text)
    if (Array.isArray(node.children)) { for (const c of node.children) walk(c); if (node.type === 'paragraph' || node.type === 'heading') out.push(' ') }
  }
  walk((body as { root?: unknown } | null)?.root)
  return out.join('')
}
const isRefl = (d: StoryRow) => d.type === 'reflection' && !!d.reflectionDate

const urlOf = (i: Img) => (i && typeof i === 'object' ? i.url ?? null : null)
const wireVisible: Where = { hidden: { not_equals: true } }

const litOf = (ymd: string): { name: string; color: LitColor } | null => { const d = litDayIfLoaded(ymd); return d ? { name: d.name, color: d.color } : null }

/** Photo graphics (Plan 16): tags, credits, logo, fallback photo. */
const getGraphics = unstable_cache(async (): Promise<GraphicsSettings> => toGraphicsSettings(await (await getPayload({ config })).findGlobal({ slug: 'photoGraphics', depth: 0, overrideAccess: true })),
  ['photo-graphics-v1'], { tags: ['photo-graphics'], revalidate: 3600 })

async function lookups(payload: Payload) {
  const y = new Date().getUTCFullYear()
  await warmLiturgy([y - 1, y, y + 1]).catch(() => {}) // decorative: on failure the tile just shows no liturgical name
  const [sections, feeds, graphics] = await Promise.all([
    payload.find({ collection: 'newsSections', sort: 'order', limit: 100, depth: 0, overrideAccess: true }),
    payload.find({ collection: 'newsFeeds', limit: 200, depth: 1, overrideAccess: true, select: { name: true, fallbackImage: true } }),
    getGraphics(),
  ])
  const fallback = graphics.fallbackPhotoId ? await payload.findByID({ collection: 'media', id: graphics.fallbackPhotoId, depth: 0, overrideAccess: true, disableErrors: true }) : null
  const secs = (sections.docs as unknown as Section[]).map((s) => ({ id: s.id, slug: s.slug, name: s.name, order: s.order ?? 0 }))
  return { sections: secs, byId: new Map(secs.map((s) => [s.id, s])), feeds: new Map((feeds.docs as unknown as FeedRow[]).map((f) => [f.id, f])), ccm: secs.find((s) => s.slug === CCM_SECTION_SLUG),
    graphics, fallbackUrl: (fallback as { url?: string | null } | null)?.url ?? null }
}
type Lookups = Awaited<ReturnType<typeof lookups>>

function wireCard(d: WireRow, l: Lookups): NewsCard {
  const feed = l.feeds.get(d.feed)
  const sec = l.byId.get(d.section)
  return {
    key: `w:${d.id}`, kind: 'wire', storyType: null, reflection: null, title: d.title, summary: d.summary ?? '', href: d.link, external: true,
    image: wireImageOf(d.image, urlOf(feed?.fallbackImage), l.fallbackUrl), imageAlt: '', source: feed?.name ?? '', tag: null, credit: null,
    sectionSlug: sec?.slug ?? '', sectionName: sec?.name ?? '', publishedAt: d.publishedAt, featured: !!d.featured, topStoryUntil: d.topStoryUntil ?? null,
  }
}
function storyCard(d: StoryRow, l: Lookups): NewsCard {
  const img = d.image && typeof d.image === 'object' ? d.image : null
  const ymd = isRefl(d) ? ymdOfStored(d.reflectionDate) : ''
  // News: the Wide shape (fallback photo when there's none); reflections keep their photo or date tile.
  const info = ymd ? null : storyPhotoInfo(d, l.graphics)
  return {
    key: `s:${d.id}`, kind: 'story', title: d.headline, external: false,
    summary: d.summary || (ymd ? toPlain(lexicalText(d.body), 200) : ''),
    href: ymd ? reflectionPath(ymd) : `/news/${d.slug}`,
    storyType: ymd ? 'reflection' : 'news', reflection: ymd ? { date: ymd, citation: d.citation ?? '', lit: litOf(ymd) } : null,
    image: info ? info.wide : img?.url ?? null, imageAlt: img?.alt || '', source: 'Catholic Community Media', tag: info?.tag ?? null, credit: info?.credit ?? null,
    sectionSlug: CCM_SECTION_SLUG, sectionName: l.ccm?.name ?? 'From Catholic Community Media', publishedAt: d.publishAt ?? d.createdAt, featured: !!d.featured, topStoryUntil: d.topStoryUntil ?? null,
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
  /** News: always the Wide shape (the fallback covers a missing photo); reflections: their photo or null. social = og:image with graphics (news only). */
  image: { url: string; alt: string; width: number | null; height: number | null; social: string | null; tag: StoryPhotoInfo['tag']; credit: string | null } | null
  basedOn: { title: string; link: string; source: string } | null
  reflection: { date: string; citation: string; lit?: { name: string; color: LitColor } | null } | null
}
export const getStory = unstable_cache(async (slug: string): Promise<StoryPage | null> => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'newsStories', where: { and: [{ slug: { equals: slug } }, { type: { not_equals: 'reflection' } }] }, limit: 1, depth: 2, overrideAccess: false })
  const d = res.docs[0] as unknown as (StoryRow & { body?: unknown; byline?: string | null; author?: { name?: string | null } | number | null; basedOn?: { title: string; link: string; feed?: { name?: string } | number } | number | null }) | undefined
  return d ? toStoryPage(d, await getGraphics()) : null
}, ['news-story-v1'], CACHE)

type FullStory = StoryRow & { byline?: string | null; author?: { name?: string | null } | number | null; basedOn?: { title: string; link: string; feed?: { name?: string } | number } | number | null }
function toStoryPage(d: FullStory, gs: GraphicsSettings): StoryPage {
  const img = d.image && typeof d.image === 'object' && d.image.url ? d.image : null
  const info = isRefl(d) ? null : storyPhotoInfo(d, gs)
  const based = d.basedOn && typeof d.basedOn === 'object' ? d.basedOn : null
  const author = d.author && typeof d.author === 'object' ? d.author.name ?? '' : ''
  return {
    id: d.id, headline: d.headline, summary: d.summary ?? '', slug: d.slug, publishedAt: d.publishAt ?? d.createdAt,
    bodyHtml: d.body && typeof d.body === 'object' && 'root' in (d.body as object) ? convertLexicalToHTML({ data: d.body as never }) : '',
    byline: d.byline?.trim() || author,
    image: info ? { url: info.wide, alt: img?.alt ?? '', width: 1600, height: 900, social: info.social, tag: info.tag, credit: info.credit }
      : img ? { url: img.url!, alt: img.alt ?? '', width: img.width ?? null, height: img.height ?? null, social: null, tag: null, credit: null } : null,
    basedOn: based ? { title: based.title, link: based.link, source: typeof based.feed === 'object' ? based.feed?.name ?? '' : '' } : null,
    reflection: isRefl(d) ? { date: ymdOfStored(d.reflectionDate), citation: d.citation ?? '', lit: litOf(ymdOfStored(d.reflectionDate)) } : null,
  }
}

const reflectionsWhere: Where = { type: { equals: 'reflection' } }

/** /reflections: published, live reflections, newest reflection date first. */
export const getReflections = unstable_cache(async (page: number) => {
  const payload = await getPayload({ config })
  const l = await lookups(payload)
  const p = Math.max(1, Math.floor(page) || 1)
  const res = await payload.find({ collection: 'newsStories', where: reflectionsWhere, sort: '-reflectionDate', limit: 20, page: p, depth: 1, overrideAccess: false })
  return { cards: (res.docs as unknown as StoryRow[]).map((d) => storyCard(d, l)), page: p, totalPages: res.totalPages }
}, ['news-reflections-v1'], CACHE)

/** /reflections/<ymd>: the published reflection for that day. */
export const getReflection = unstable_cache(async (ymd: string): Promise<StoryPage | null> => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'newsStories', limit: 1, depth: 1, overrideAccess: false, sort: '-publishAt',
    where: { and: [reflectionsWhere, { reflectionDate: { greater_than_equal: `${ymd}T00:00:00.000Z`, less_than_equal: `${ymd}T23:59:59.999Z` } }] } })
  const d = res.docs[0] as unknown as FullStory | undefined
  const year = +ymd.slice(0, 4)
  if (Number.isFinite(year)) await warmLiturgy([year]).catch(() => {}) // decorative: failure just means no liturgical name
  return d ? toStoryPage(d, await getGraphics()) : null
}, ['news-reflection-v1'], CACHE)

/** The newest published reflections, for /reflections/feed.xml. */
export const getFeedReflections = unstable_cache(async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'newsStories', where: reflectionsWhere, sort: '-publishAt', limit: 20, depth: 0, overrideAccess: false })
  return (res.docs as unknown as StoryRow[]).filter(isRefl).map((d) => ({ title: d.headline, summary: d.summary || toPlain(lexicalText(d.body), 300), path: reflectionPath(ymdOfStored(d.reflectionDate)), publishedAt: d.publishAt ?? d.createdAt }))
}, ['news-reflections-feed-v1'], CACHE)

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
  const res = await findStories(payload, { type: { not_equals: 'reflection' } }, 20)
  return (res.docs as unknown as StoryRow[]).map((d) => ({ title: d.headline, summary: d.summary ?? '', path: `/news/${d.slug}`, publishedAt: d.publishAt ?? d.createdAt }))
}, ['news-feed-v1'], CACHE)
