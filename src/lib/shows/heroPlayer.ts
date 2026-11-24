import type { ShowSummary } from '@/lib/episodes/types'

/** The Local Program hero's player embed (click-to-load), or null when none is chosen or its id is missing. */
export function heroPlayerEmbed(s: Pick<ShowSummary, 'heroPlayer' | 'youtubePlaylistId' | 'lightcastVodId' | 'name'>) {
  if (s.heroPlayer === 'youtube' && s.youtubePlaylistId)
    return { src: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(s.youtubePlaylistId)}&autoplay=1`, title: `${s.name} playlist`, label: `Watch ${s.name}` }
  if (s.heroPlayer === 'lightcast' && s.lightcastVodId)
    return { src: `https://www.lightcast.com/embed/player.php?id=${encodeURIComponent(s.lightcastVodId)}&type=vod`, title: s.name, label: `Watch ${s.name}` }
  return null
}
