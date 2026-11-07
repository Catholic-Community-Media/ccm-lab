import { plainText } from './parsePodcast'
import type { ParsedEpisode } from './types'

const HIDDEN = new Set(['Private video', 'Deleted video'])

export function parseYouTubePlaylistItems(json: unknown): ParsedEpisode[] {
  const items = (json as { items?: unknown })?.items
  if (!Array.isArray(items)) return []
  const out: ParsedEpisode[] = []
  for (const it of items) {
    const sn = (it as any)?.snippet
    const videoId: string | undefined = sn?.resourceId?.videoId
    const published = new Date(sn?.publishedAt ?? '')
    if (!videoId || !sn?.title || HIDDEN.has(sn.title) || Number.isNaN(published.getTime())) continue
    const t = sn.thumbnails ?? {}
    const summary = plainText(sn.description ?? '')
    out.push({
      guid: `yt:${videoId}`,
      title: sn.title,
      publishedAt: published.toISOString(),
      videoId,
      artworkUrl: (t.maxres ?? t.high ?? t.medium ?? t.default)?.url,
      summary: summary || undefined,
      link: `https://www.youtube.com/watch?v=${videoId}`,
    })
  }
  return out
}
