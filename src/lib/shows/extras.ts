import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { SHOW_EXTRAS_TAG } from '@/collections/ShowExtras'
import { hasTodayBlock, hydrateLayout, playlistIds, vimeoIds } from '@/lib/blocks/hydrate'
import { validateLayout, type PageLayout } from '@/lib/blocks/layout'
import { getVimeoThumbs } from '@/lib/blocks/vimeoThumb'
import { getPlaylistVideos, type FeedVideo } from '@/lib/blocks/youtubeFeed'

const readExtras = unstable_cache(async (showId: number | string): Promise<PageLayout | null> => {
  const payload = await getPayload({ config })
  const r = await payload.find({ collection: 'showExtras', where: { show: { equals: showId } }, limit: 1, depth: 0, pagination: false })
  const raw = (r.docs[0] as { layout?: unknown } | undefined)?.layout
  const v = raw ? validateLayout(raw) : null
  return v?.ok && v.layout.content.length ? v.layout : null
}, ['show-extras-v1'], { tags: [SHOW_EXTRAS_TAG], revalidate: 3600 })

/** The show's extras layout, ready to render (Latest videos hydrated), or null when there is none. Never throws: optional content must not break a show page. */
export async function getShowExtras(showId: number | string): Promise<PageLayout | null> {
  try {
    const stored = await readExtras(showId)
    if (!stored) return null
    // People and Side menu aren't offered here (no page context). Latest videos, video stills and Today in the Church need data.
    const lists = playlistIds(stored)
    const vids = vimeoIds(stored)
    const wantsToday = hasTodayBlock(stored)
    const [videos, vimeo, today] = await Promise.all([
      Promise.all(lists.map(async (id) => [id, await getPlaylistVideos(id)] as const)).then((p) => Object.fromEntries(p) as Record<string, FeedVideo[]>),
      getVimeoThumbs(vids),
      wantsToday ? import('@/lib/liturgy/queries').then((m) => m.getToday()) : null,
    ])
    return hydrateLayout(stored, { staff: [], sideNav: null, videos, vimeo, today })
  } catch (err) {
    console.error('[showExtras] skipped:', err instanceof Error ? err.message : err)
    return null
  }
}
