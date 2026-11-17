import type { StaffSection } from '@/lib/staff/directory'
import type { SideNav } from '@/lib/site/sideNav'
import { youtubePlaylistId } from './embeds'
import { mapBlocks, type PageLayout } from './layout'
import type { FeedVideo } from './youtubeFeed'

/** Playlist ids used by the LatestVideos modules of a layout (for the caller to fetch). */
export function playlistIds(layout: PageLayout): string[] {
  const ids = new Set<string>()
  mapBlocks(layout, (b) => {
    if (b.type === 'LatestVideos') {
      const id = youtubePlaylistId(String(b.props.url ?? ''))
      if (id) ids.add(id)
    }
    return b
  })
  return [...ids]
}

/** Fills server-side data into modules that need it before rendering (pure: callers fetch the data). */
export function hydrateLayout(layout: PageLayout, ctx: { pageKey?: string; staff: StaffSection[]; sideNav: SideNav | null; videos?: Record<string, FeedVideo[]> }): PageLayout {
  return mapBlocks(layout, (b) => {
    if (b.type === 'People') {
      const pick = b.props.section as { id?: number | string } | null | undefined
      const sections = pick?.id != null ? ctx.staff.filter((s) => String(s.id) === String(pick.id)) : ctx.staff
      return { ...b, props: { ...b.props, sections } }
    }
    if (b.type === 'SideNav') return { ...b, props: { ...b.props, nav: ctx.sideNav } }
    if (b.type === 'LatestVideos') {
      const id = youtubePlaylistId(String(b.props.url ?? ''))
      return { ...b, props: { ...b.props, videos: (id && ctx.videos?.[id]) || [] } }
    }
    return b
  })
}
