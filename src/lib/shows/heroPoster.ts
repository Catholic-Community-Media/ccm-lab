import type { ShowSummary } from '@/lib/episodes/types'
import { videoPoster } from '@/lib/blocks/posters'
import { getPlaylistVideos } from '@/lib/blocks/youtubeFeed'

/** The Local Program hero player's still: the playlist's newest video, or for Lightcast (no thumbnail service) the banner. */
export async function heroPoster(s: Pick<ShowSummary, 'heroPlayer' | 'youtubePlaylistId' | 'heroBannerUrl' | 'artworkUrl'>): Promise<string[]> {
  if (s.heroPlayer === 'youtube' && s.youtubePlaylistId) {
    const list = s.youtubePlaylistId
    return videoPoster('youtube', list, { videos: { [list]: await getPlaylistVideos(list) } })
  }
  const still = s.heroBannerUrl ?? s.artworkUrl
  return s.heroPlayer === 'lightcast' && still ? [still] : []
}
