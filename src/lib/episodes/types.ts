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
