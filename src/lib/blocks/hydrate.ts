import type { StaffSection } from '@/lib/staff/directory'
import type { SideNav } from '@/lib/site/sideNav'
import { youtubePlaylistId } from './embeds'
import { videoPoster, vimeoId, youtubeVideoId } from './posters'
import { mapBlocks, type PageLayout } from './layout'
import type { FeedVideo } from './youtubeFeed'
import type { PublicForm } from '@/lib/forms/types'
import type { NewsCard } from '@/lib/news/types'
import type { DayInfo } from '@/lib/liturgy/types'

type UpcomingKind = 'ccm' | 'community' | null
const upcomingSpec = (props: Record<string, unknown>): { count: number; kind: UpcomingKind; key: string } => {
  const count = Math.min(Math.max(Math.round(Number(props.count)) || 3, 1), 12)
  const kind: UpcomingKind = props.kind === 'ccm' || props.kind === 'community' ? props.kind : null
  return { count, kind, key: `${count}:${kind ?? 'all'}` }
}

/** Distinct count/kind pairs used by the UpcomingEvents modules of a layout (for the caller to fetch). */
export function upcomingSpecs(layout: PageLayout): { count: number; kind: UpcomingKind }[] {
  const seen = new Map<string, { count: number; kind: UpcomingKind }>()
  mapBlocks(layout, (b) => {
    if (b.type === 'UpcomingEvents') { const s = upcomingSpec(b.props); seen.set(s.key, { count: s.count, kind: s.kind }) }
    return b
  })
  return [...seen.values()]
}

const latestNewsSpec = (props: Record<string, unknown>): { count: number; sections: string[] | null; key: string } => {
  const count = Math.min(Math.max(Math.round(Number(props.count)) || 4, 1), 12)
  const list = String(props.sections ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  const sections = list.length ? list : null
  return { count, sections, key: `${count}:${sections ? sections.join(',') : 'all'}` }
}

/** Distinct count/sections pairs used by the LatestNews modules of a layout (for the caller to fetch). */
export function latestNewsSpecs(layout: PageLayout): { count: number; sections: string[] | null; key: string }[] {
  const seen = new Map<string, { count: number; sections: string[] | null; key: string }>()
  mapBlocks(layout, (b) => {
    if (b.type === 'LatestNews') { const s = latestNewsSpec(b.props); seen.set(s.key, s) }
    return b
  })
  return [...seen.values()]
}

/** Whether a layout has a Today in the Church module (the caller then loads today once). */
export function hasTodayBlock(layout: PageLayout): boolean {
  let found = false
  mapBlocks(layout, (b) => { if (b.type === 'TodayInTheChurch') found = true; return b })
  return found
}

/** Playlist ids a layout needs fetched: Latest videos modules, and YouTube modules showing a whole playlist (for its still). */
export function playlistIds(layout: PageLayout): string[] {
  const ids = new Set<string>()
  mapBlocks(layout, (b) => {
    const url = String(b.props.url ?? '')
    if (b.type === 'LatestVideos' || (b.type === 'YouTube' && !youtubeVideoId(url))) {
      const id = youtubePlaylistId(url)
      if (id) ids.add(id)
    }
    return b
  })
  return [...ids]
}

/** Vimeo video ids used by Vimeo modules (for the caller to look up their stills). */
export function vimeoIds(layout: PageLayout): string[] {
  const ids = new Set<string>()
  mapBlocks(layout, (b) => {
    const id = b.type === 'Vimeo' ? vimeoId(String(b.props.url ?? '')) : null
    if (id) ids.add(id)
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
export function hydrateLayout(layout: PageLayout, ctx: { pageKey?: string; staff: StaffSection[]; sideNav: SideNav | null; videos?: Record<string, FeedVideo[]>; vimeo?: Record<string, string>; forms?: Record<number, PublicForm>; upcoming?: Record<string, unknown[]>; news?: Record<string, NewsCard[]>; today?: DayInfo | null }): PageLayout {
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
    if (b.type === 'YouTube' || b.type === 'Vimeo') {
      const poster = videoPoster(b.type === 'YouTube' ? 'youtube' : 'vimeo', String(b.props.url ?? ''), { videos: ctx.videos, vimeo: ctx.vimeo })
      return { ...b, props: { ...b.props, poster } }
    }
    if (b.type === 'Form') {
      const id = (b.props.form as { id?: number } | null | undefined)?.id
      return { ...b, props: { ...b.props, def: (id != null && ctx.forms?.[id]) || null } }
    }
    if (b.type === 'UpcomingEvents') return { ...b, props: { ...b.props, items: ctx.upcoming?.[upcomingSpec(b.props).key] ?? [] } }
    if (b.type === 'LatestNews') return { ...b, props: { ...b.props, items: ctx.news?.[latestNewsSpec(b.props).key] ?? [] } }
    if (b.type === 'TodayInTheChurch') return { ...b, props: { ...b.props, today: ctx.today ?? null } }
    return b
  })
}
