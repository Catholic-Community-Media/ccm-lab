import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { LayoutView } from '@/blocks/LayoutView'
import { hydrateLayout, playlistIds } from '@/lib/blocks/hydrate'
import { validateLayout } from '@/lib/blocks/layout'
import { getPlaylistVideos, type FeedVideo } from '@/lib/blocks/youtubeFeed'

const getFooterTop = unstable_cache(async () => {
  const payload = await getPayload({ config })
  const g = await payload.findGlobal({ slug: 'footerTop', depth: 0 })
  const r = g?.layout ? validateLayout(g.layout) : null
  return r?.ok && r.layout.content.length ? r.layout : null
}, ['footer-top-v1'], { tags: ['footer-top'], revalidate: 3600 })

/** Optional strip above the site footer (banner/announcement), built in the page editor. */
export async function FooterTop() {
  // Optional chrome: a database error here (e.g. a missing table) must not take down every page.
  const stored = await getFooterTop().catch((err: unknown) => {
    console.error('[FooterTop] skipped:', err instanceof Error ? err.message : err)
    return null
  })
  if (!stored) return null
  // People and Side menu aren't offered here (no page context); Latest videos is, and needs its feed.
  const lists = playlistIds(stored)
  const videos: Record<string, FeedVideo[]> = Object.fromEntries(await Promise.all(lists.map(async (id) => [id, await getPlaylistVideos(id)] as const)))
  const layout = lists.length ? hydrateLayout(stored, { staff: [], sideNav: null, videos }) : stored
  return <aside className="footer-top" aria-label="Announcement"><LayoutView layout={layout} /></aside>
}
