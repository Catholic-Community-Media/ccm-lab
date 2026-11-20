'use client'
import { Icon } from '@/components/icons'
import { isActive } from '@/player/labels'
import { usePlayer } from '@/player/PlayerProvider'

/** overflowFM strip under Today: avatar, name and one Play button. Song title and art join it once the station can report them. */
export function MusicFeature() {
  const { stations, station, state, playStation, pause } = usePlayer()
  const music = stations.find((s) => s.kind === 'music')
  if (!music) return null
  const playing = station?.key === music.key && state.source?.kind === 'live' && isActive(state)
  return (
    <section className="home-music" aria-labelledby="home-music-title">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="home-music__avatar" src={music.artwork || '/icons/ccr-logo-blue-bg-512x512.png'} alt="" width={96} height={96} />
      <div className="home-music__text">
        <p className="ui-kicker">Also streaming</p>
        <h2 id="home-music-title">{music.name}</h2>
        {music.tagline ? <p className="home-music__tagline">{music.tagline}</p> : null}
      </div>
      <button type="button" className="ui-btn ui-btn--primary ui-btn--lg home-music__play" onClick={() => (playing ? pause() : playStation(music.key))} aria-label={playing ? `Pause ${music.name}` : `Play ${music.name}`}>
        <Icon name={playing ? 'pause' : 'play'} />
        {playing ? 'Pause' : 'Play'}
      </button>
    </section>
  )
}
