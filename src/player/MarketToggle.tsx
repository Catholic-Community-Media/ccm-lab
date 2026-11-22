'use client'
import { useId } from 'react'
import { usePlayer } from './PlayerProvider'

/** Station switch (Baton Rouge | New Orleans | overflowFM). While an episode is loaded, choosing a station returns to live there. */
export function MarketToggle({ className, radioOnly }: { className?: string; radioOnly?: boolean }) {
  const { stations: all, station, setMarket } = usePlayer()
  // radioOnly: just the two AM/FM markets (home hero); the music stream gets its own card there.
  const stations = radioOnly ? all.filter((s) => s.kind === 'radio') : all
  const name = useId()
  if (!station) return null
  return (
    <fieldset className={`seg-control${stations.length > 2 ? ' seg-control--3' : ''}${className ? ` ${className}` : ''}`}>
      <legend className="visually-hidden">Station</legend>
      {stations.map((m) => (
        <label key={m.key}>
          <input type="radio" name={name} value={m.key} checked={m.key === station.key} onChange={() => setMarket(m.key)} />
          <span>{m.name}</span>
        </label>
      ))}
    </fieldset>
  )
}

/** Shown while an episode is loaded: one tap back to the live stream of the current market. */
export function BackToLive({ className }: { className?: string }) {
  const { state, station, playLive } = usePlayer()
  if (state.source?.kind !== 'episode') return null
  const name = station?.kind === 'music' ? station.name : 'Live radio'
  return (
    <button type="button" className={`player__live${className ? ` ${className}` : ''}`} onClick={playLive} aria-label={station?.kind === 'music' ? `Back to ${station.name}` : 'Back to live radio'}>
      <span className="player__live-dot" aria-hidden="true" />
      {name}
    </button>
  )
}
