import { toPlaylistId } from '@/lib/blocks/embeds'
import type { Payload } from 'payload'
import { parsePodcastRss } from './parsePodcast'
import { parseYouTubePlaylistItems } from './parseYouTube'
import { planEpisodeWrites } from './plan'
import type { ParsedEpisode } from './types'

export type IngestDeps = { fetch: typeof fetch; youtubeKey?: string; log?: (msg: string) => void }
export type ShowResult = { slug: string; created: number; updated: number; error?: string }

const UA = { 'user-agent': 'CCM-Lab/1.0 (+https://catholiccommunityradio.org)' }

async function getText(deps: IngestDeps, url: string): Promise<string> {
  const res = await deps.fetch(url, { headers: UA, signal: AbortSignal.timeout(15_000) })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${new URL(url).host}`)
  return res.text()
}

async function parsedFor(show: any, deps: IngestDeps): Promise<{ episodes: ParsedEpisode[]; artworkUrl?: string } | null> {
  if (show.onDemandSource === 'podbean' && show.podcastRssUrl) {
    const feed = parsePodcastRss(await getText(deps, show.podcastRssUrl))
    return { episodes: feed.episodes, artworkUrl: feed.artworkUrl }
  }
  const listId = toPlaylistId(show.youtubePlaylistId)
  if (show.onDemandSource === 'youtube' && listId) {
    if (!deps.youtubeKey) return null // no key: skip quietly (Watch page links to the channel)
    const url = new URL('https://www.googleapis.com/youtube/v3/playlistItems')
    url.search = new URLSearchParams({ part: 'snippet', maxResults: '25', playlistId: listId, key: deps.youtubeKey }).toString()
    return { episodes: parseYouTubePlaylistItems(JSON.parse(await getText(deps, url.toString()))) }
  }
  return null
}

export async function fetchAllShows(payload: Payload, deps: IngestDeps): Promise<ShowResult[]> {
  const shows = await payload.find({ collection: 'shows', limit: 100, depth: 0, pagination: false })
  const results: ShowResult[] = []
  for (const show of shows.docs as any[]) {
    try {
      const parsed = await parsedFor(show, deps)
      if (!parsed) continue
      const existing = await payload.find({ collection: 'episodes', where: { show: { equals: show.id } }, limit: 1000, depth: 0, pagination: false })
      const writes = planEpisodeWrites(existing.docs as any[], parsed.episodes)
      for (const data of writes.create) await payload.create({ collection: 'episodes', data: { ...data, show: show.id } as never })
      for (const u of writes.update) await payload.update({ collection: 'episodes', id: u.id, data: u.data as never })
      await payload.update({
        collection: 'shows',
        id: show.id,
        data: { lastFetchedAt: new Date().toISOString(), lastError: '', ...(parsed.artworkUrl ? { artworkUrl: parsed.artworkUrl } : {}) } as never,
      })
      results.push({ slug: show.slug, created: writes.create.length, updated: writes.update.length })
    } catch (err) {
      const error = (err as Error).message ?? String(err)
      deps.log?.(`fetchEpisodes ${show.slug}: ${error}`)
      try {
        await payload.update({ collection: 'shows', id: show.id, data: { lastError: error.slice(0, 300) } as never })
      } catch (updateErr) {
        deps.log?.(`fetchEpisodes ${show.slug}: could not record lastError: ${(updateErr as Error).message ?? String(updateErr)}`)
      }
      results.push({ slug: show.slug, created: 0, updated: 0, error })
    }
  }
  return results
}
