import type { EpisodeSource } from '@/player/state'
import type { EpisodeView } from './types'

export function toEpisodeSource(ep: EpisodeView): EpisodeSource | null {
  if (!ep.audioUrl) return null
  return { kind: 'episode', id: `ep-${ep.id}`, url: ep.audioUrl, title: ep.title, artwork: ep.artworkUrl, showName: ep.show.name }
}
