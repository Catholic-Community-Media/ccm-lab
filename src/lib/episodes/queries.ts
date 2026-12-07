import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { toShow } from './toShow'
import { EPISODES_TAG, SHOWS_TAG, type EpisodeView, type NetworkSummary, type ShowSummary } from './types'

export const getVisibleShows = unstable_cache(
  async (): Promise<ShowSummary[]> => {
    const payload = await getPayload({ config })
    const r = await payload.find({ collection: 'shows', where: { visible: { equals: true } }, sort: 'name', limit: 100, depth: 1, pagination: false })
    return r.docs.map(toShow)
  },
  ['shows-visible'],
  { tags: [SHOWS_TAG], revalidate: 3600 },
)

export const getShowBySlug = unstable_cache(
  async (slug: string): Promise<ShowSummary | null> => {
    const payload = await getPayload({ config })
    const r = await payload.find({ collection: 'shows', where: { and: [{ slug: { equals: slug } }, { visible: { equals: true } }] }, limit: 1, depth: 1 })
    return r.docs[0] ? toShow(r.docs[0]) : null
  },
  ['show-by-slug'],
  { tags: [SHOWS_TAG], revalidate: 3600 },
)

/** A show that exists but is hidden (staff or the off-air sync); its address goes to /shows instead of a 404. */
export const isHiddenShow = unstable_cache(
  async (slug: string): Promise<boolean> => {
    const payload = await getPayload({ config })
    const r = await payload.count({ collection: 'shows', overrideAccess: true, where: { and: [{ slug: { equals: slug } }, { visible: { equals: false } }] } })
    return r.totalDocs > 0
  },
  ['show-hidden'],
  { tags: [SHOWS_TAG], revalidate: 3600 },
)

export const getEpisodes = unstable_cache(
  async ({ showSlug, limit, videoOnly }: { showSlug?: string; limit: number; videoOnly?: boolean }): Promise<EpisodeView[]> => {
    const payload = await getPayload({ config })
    const where: any = { and: [] }
    if (showSlug) where.and.push({ 'show.slug': { equals: showSlug } })
    if (videoOnly) where.and.push({ videoId: { exists: true } })
    const r = await payload.find({ collection: 'episodes', where, sort: '-publishedAt', limit, depth: 1 })
    return r.docs.map((d: any) => ({
      id: d.id, title: d.title, publishedAt: d.publishedAt, audioUrl: d.audioUrl || undefined,
      durationSec: d.durationSec ?? undefined, videoId: d.videoId || undefined,
      artworkUrl: d.artworkUrl || (typeof d.show?.artwork === 'object' && d.show.artwork?.url) || d.show?.artworkUrl || undefined, summary: d.summary || undefined, link: d.link || undefined,
      show: { name: d.show?.name ?? '', slug: d.show?.slug ?? '' },
    }))
  },
  ['episodes'],
  { tags: [EPISODES_TAG], revalidate: 1800 },
)
