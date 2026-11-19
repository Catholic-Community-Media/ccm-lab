'use client'
import { Icon } from '@/components/icons'
import { isActive } from '@/player/labels'
import { usePlayer } from '@/player/PlayerProvider'

/** /listen: the music stream (overflowFM) as its own card with one Play / Pause button. */
export function MusicStationCard() {
  const { stations, station, state, playStation, pause } = usePlayer()
  const music = stations.find((s) => s.kind === 'music')
  if (!music) return null
  const playing = station?.key === music.key && state.source?.kind === 'live' && isActive(state)
  return (
    <section className="listen__box listen__music" aria-labelledby="music-station">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="listen__music-art" src={music.artwork || '/icons/ccr-logo-blue-bg-512x512.png'} alt="" width={96} height={96} />
      <div className="listen__music-text">
        <h2 id="music-station">{music.name}</h2>
        {music.tagline ? <p>{music.tagline}</p> : null}
      </div>
      <button type="button" className="btn btn--brand listen__music-play" onClick={() => (playing ? pause() : playStation(music.key))} aria-label={playing ? `Pause ${music.name}` : `Play ${music.name}`}>
        <Icon name={playing ? 'pause' : 'play'} />
        {playing ? 'Pause' : 'Play'}
      </button>
    </section>
  )
}
