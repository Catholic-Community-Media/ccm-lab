'use client'
import Image from 'next/image'
import { Icon } from '@/components/icons'
import { toEpisodeSource } from '@/lib/episodes/toEpisodeSource'
import type { EpisodeView } from '@/lib/episodes/types'
import { usePlayer } from '@/player/PlayerProvider'

const dateFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric' })

export function EpisodeList({ episodes }: { episodes: EpisodeView[] }) {
  const { state, playEpisode, toggle } = usePlayer()
  if (!episodes.length) return <p className="muted">No episodes yet. Check back soon.</p>
  return (
    <ul className="episodes">
      {episodes.map((ep) => {
        const src = toEpisodeSource(ep)
        const current = !!src && state.source?.kind === 'episode' && state.source.id === src.id
        const playing = current && (state.status === 'playing' || state.status === 'loading')
        return (
          <li key={ep.id} className="episode">
            {ep.artworkUrl ? (
              <Image className="episode__art" src={ep.artworkUrl} alt="" width={96} height={96} />
            ) : (
              <span className="episode__art episode__art--empty" aria-hidden="true" />
            )}
            <div className="episode__body">
              <h3 className="episode__title">{ep.title}</h3>
              <p className="episode__meta">
                {dateFmt.format(new Date(ep.publishedAt))}
                {ep.durationSec ? ` · ${Math.max(1, Math.round(ep.durationSec / 60))} min` : ''}
              </p>
              {ep.summary ? <p className="episode__summary">{ep.summary}</p> : null}
              {src ? (
                <button type="button" className="episode__play" aria-label={playing ? `Pause ${ep.title}` : `Play ${ep.title}`} onClick={() => (current ? toggle() : playEpisode(src))}>
                  <Icon name={playing ? 'pause' : 'play'} />
                  <span aria-hidden="true">{playing ? 'Pause' : 'Play'}</span>
                </button>
              ) : ep.videoId && ep.link ? (
                <a className="episode__play" href={ep.link} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
              ) : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
