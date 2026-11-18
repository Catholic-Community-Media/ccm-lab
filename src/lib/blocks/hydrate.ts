import type { StaffSection } from '@/lib/staff/directory'
import type { SideNav } from '@/lib/site/sideNav'
import { youtubePlaylistId } from './embeds'
import { mapBlocks, type PageLayout } from './layout'
import type { FeedVideo } from './youtubeFeed'
import type { PublicForm } from '@/lib/forms/types'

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

/** Form ids picked by Form modules (for the caller to load). */
export function formIds(layout: PageLayout): number[] {
  const ids = new Set<number>()
  mapBlocks(layout, (b) => {
    const id = (b.props.form as { id?: unknown } | null | undefined)?.id
    if (b.type === 'Form' && typeof id === 'number') ids.add(id)
    return b
  })
  return [...ids]
}

/** Fills server-side data into modules that need it before rendering (pure: callers fetch the data). */
export function hydrateLayout(layout: PageLayout, ctx: { pageKey?: string; staff: StaffSection[]; sideNav: SideNav | null; videos?: Record<string, FeedVideo[]>; forms?: Record<number, PublicForm> }): PageLayout {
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
    if (b.type === 'Form') {
      const id = (b.props.form as { id?: number } | null | undefined)?.id
      return { ...b, props: { ...b.props, def: (id != null && ctx.forms?.[id]) || null } }
    }
    return b
  })
}
