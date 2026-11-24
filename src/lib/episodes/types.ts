import type { ProducedBy } from '@/lib/shows/producedBy'
import type { MysterySet } from '@/lib/rosary'

export type ParsedEpisode = {
  guid: string
  title: string
  publishedAt: string // ISO 8601
  audioUrl?: string // https only
  durationSec?: number
  videoId?: string
  artworkUrl?: string
  summary?: string // plain text, ≤ 600 chars
  link?: string
}

export type ParsedFeed = {
  title: string
  artworkUrl?: string
  episodes: ParsedEpisode[]
}

export const SHOWS_TAG = 'shows'
export const EPISODES_TAG = 'episodes'

export type NetworkSummary = { name: string; slug: string; attributionName?: string; website?: string }
export type ShowSummary = { id: number | string; name: string; slug: string; producedBy: ProducedBy; network?: NetworkSummary; onDemandSource: 'podbean' | 'lightcast' | 'youtube' | 'none'; description?: string; hosts?: string; artworkUrl?: string; externalUrl?: string; lightcastVodId?: string; callIn?: string; ewtnSlug?: string; ewtnRecent: { title: string; date: string }[]; youtubePlaylistId?: string; artworkShape: 'square' | 'wide'; pageStyle: 'standard' | 'local'; heroBannerUrl?: string; heroPlayer: 'youtube' | 'lightcast' | 'none'; mysteries: { set: MysterySet; lightcastItemId: string; audioUrl?: string }[] }
export type EpisodeView = { id: number | string; title: string; publishedAt: string; audioUrl?: string; durationSec?: number; videoId?: string; artworkUrl?: string; summary?: string; link?: string; show: { name: string; slug: string } }
