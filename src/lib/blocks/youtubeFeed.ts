import { unstable_cache } from 'next/cache'

export type FeedVideo = { videoId: string; title: string; publishedAt: string; thumbnail: string }

/** Playlist id the e2e suite uses; outside production it is answered from tests/fixtures instead of YouTube. */
export const E2E_FIXTURE_PLAYLIST = 'PLccmE2Efixture0000'

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }
const decode = (s: string) => s.replace(/&(?:amp|lt|gt|quot|#39);/g, (m) => ENTITIES[m])
const tag = (block: string, name: string) => block.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1]

/** Reads the public YouTube playlist Atom feed (no XML dependency; the format is fixed). Newest first; [] if it is not a feed. */
export function parsePlaylistFeed(xml: string): FeedVideo[] {
  const out: FeedVideo[] = []
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const block = m[1]
    const videoId = tag(block, 'yt:videoId')
    const publishedAt = tag(block, 'published')
    if (!videoId || !publishedAt || Number.isNaN(Date.parse(publishedAt))) continue
    const thumbnail = block.match(/<media:thumbnail[^>]*\burl="([^"]+)"/)?.[1] ?? ''
    out.push({ videoId, title: decode(tag(block, 'title') ?? ''), publishedAt, thumbnail: decode(thumbnail) })
  }
  return out.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}

/** Throws on any failure, so unstable_cache never stores a failed fetch as an empty list for an hour. */
export async function fetchFeed(listId: string): Promise<FeedVideo[]> {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(listId)}`, { signal: AbortSignal.timeout(5000), next: { revalidate: 3600 } })
  if (!res.ok) throw new Error(`YouTube feed ${res.status}`)
  return parsePlaylistFeed(await res.text())
}

const cached = unstable_cache(fetchFeed, ['youtube-feed-v1'], { tags: ['youtube-feeds'], revalidate: 3600 })

/** The newest videos of a playlist (up to 15). Never throws; [] on any failure. */
export async function getPlaylistVideos(listId: string): Promise<FeedVideo[]> {
  try {
    if (listId === E2E_FIXTURE_PLAYLIST && process.env.NODE_ENV !== 'production') {
      const { readFile } = await import('node:fs/promises')
      return parsePlaylistFeed(await readFile(`${process.cwd()}/tests/fixtures/youtube-playlist-feed.xml`, 'utf8'))
    }
    return await cached(listId)
  } catch { return [] }
}
