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

export type ShowSummary = { id: number | string; name: string; slug: string; kind: 'local' | 'national'; network?: 'ewtn' | 'ave-maria' | 'other'; networkName?: string; onDemandSource: 'podbean' | 'lightcast' | 'youtube' | 'none'; description?: string; hosts?: string; artworkUrl?: string; externalUrl?: string; lightcastVodId?: string; callIn?: string; ewtnSlug?: string; ewtnRecent: { title: string; date: string }[]; youtubePlaylistId?: string; mysteries: { set: MysterySet; lightcastItemId: string; audioUrl?: string }[] }
export type EpisodeView = { id: number | string; title: string; publishedAt: string; audioUrl?: string; durationSec?: number; videoId?: string; artworkUrl?: string; summary?: string; link?: string; show: { name: string; slug: string } }
