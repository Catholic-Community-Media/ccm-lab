'use client'

import { Icon } from '@/components/icons'
import type { MarketKey } from '@/lib/markets'
import { isActive, statusText, toggleLabel } from '@/player/labels'
import { usePlayer } from '@/player/PlayerProvider'

/** Large on-page player for /listen (Signal mockup `[data-ui="listen"]`). Drives the same persistent player as the bar. */
export function ListenHero() {
  const { state, markets, market, setMarket, toggle } = usePlayer()
  if (!market) return null
  const active = isActive(state)
  const label = toggleLabel(state)
  const status = statusText(state)

  return (
    <section className="listen-hero" aria-label="Listen live">
      <p className="eyebrow">Listen live</p>
      <img className="listen-hero__art" src="/icons/ccr-logo-blue-bg-512x512.png" alt="" width={512} height={512} />
      <h1>Listen Live</h1>
      <button type="button" className={`play-big${active ? ' is-playing' : ''}`} onClick={toggle} aria-label={label}>
        <span className="play-big__disc" aria-hidden="true">
          <Icon name={active ? 'pause' : 'play'} />
        </span>
        <span className="play-big__text">
          <b>{label}</b>
          <small>
            {market.name}
            {status ? ` · ${status}` : ''}
          </small>
        </span>
      </button>
      <fieldset className="seg-control">
        <legend className="visually-hidden">Market</legend>
        {markets.map((m) => (
          <label key={m.key}>
            <input
              type="radio"
              name="listen-market"
              value={m.key}
              checked={m.key === market.key}
              onChange={() => setMarket(m.key as MarketKey)}
            />
            <span>{m.name}</span>
          </label>
        ))}
      </fieldset>
    </section>
  )
}
