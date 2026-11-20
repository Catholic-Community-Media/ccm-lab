'use client'
import { Icon } from '@/components/icons'
import { Card } from '@/components/ui'
import { toEpisodeSource } from '@/lib/episodes/toEpisodeSource'
import type { EpisodeView } from '@/lib/episodes/types'
import { isActive } from '@/player/labels'
import { usePlayer } from '@/player/PlayerProvider'

const dateFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric' })

/** Square episode cards (a swipe row on phones, a grid on desktop); Play goes straight into the player bar. */
export function RecentEpisodes({ episodes }: { episodes: EpisodeView[] }) {
  const { state, playEpisode, toggle } = usePlayer()
  if (!episodes.length) return <p className="muted">No episodes yet. Check back soon.</p>
  return (
    <ul className="home-episodes" aria-label="Recent episodes">
      {episodes.map((ep) => {
        const src = toEpisodeSource(ep)
        const current = !!src && state.source?.kind === 'episode' && state.source.id === src.id
        const playing = current && isActive(state)
        return (
          <li key={ep.id}>
            <Card
              href={`/shows/${ep.show.slug}`}
              media={ep.artworkUrl ? { src: ep.artworkUrl, alt: '' } : null}
              ratio="square"
              variant="compact"
              kicker={ep.show.name}
              title={ep.title}
              meta={dateFmt.format(new Date(ep.publishedAt))}
            >
              {src && (
                <button type="button" className="ui-btn ui-btn--ghost home-episodes__play" aria-label={playing ? `Pause ${ep.title}` : `Play ${ep.title}`} onClick={() => (current ? toggle() : playEpisode(src))}>
                  <Icon name={playing ? 'pause' : 'play'} />
                  <span aria-hidden="true">{playing ? 'Pause' : 'Play'}</span>
                </button>
              )}
            </Card>
          </li>
        )
      })}
    </ul>
  )
}
