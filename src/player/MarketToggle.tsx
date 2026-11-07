'use client'
import { useId } from 'react'
import type { MarketKey } from '@/lib/markets'
import { usePlayer } from './PlayerProvider'

/** Two-position market switch (Baton Rouge | New Orleans). While an episode is loaded, choosing a market returns to live radio there. */
export function MarketToggle({ className }: { className?: string }) {
  const { markets, market, setMarket } = usePlayer()
  const name = useId()
  if (!market) return null
  return (
    <fieldset className={`seg-control${className ? ` ${className}` : ''}`}>
      <legend className="visually-hidden">Market</legend>
      {markets.map((m) => (
        <label key={m.key}>
          <input type="radio" name={name} value={m.key} checked={m.key === market.key} onChange={() => setMarket(m.key as MarketKey)} />
          <span>{m.name}</span>
        </label>
      ))}
    </fieldset>
  )
}

/** Shown while an episode is loaded: one tap back to the live stream of the current market. */
export function BackToLive({ className }: { className?: string }) {
  const { state, playLive } = usePlayer()
  if (state.source?.kind !== 'episode') return null
  return (
    <button type="button" className={`player__live${className ? ` ${className}` : ''}`} onClick={playLive} aria-label="Back to live radio">
      <span className="player__live-dot" aria-hidden="true" />
      Live radio
    </button>
  )
}
