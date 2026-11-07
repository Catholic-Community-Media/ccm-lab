'use client'

import type { RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@/components/icons'
import type { MarketKey } from '@/lib/markets'
import { DONATE_URL, isActive, statusText, toggleLabel } from './labels'
import { usePlayer } from './PlayerProvider'
import { SeekControls } from './SeekControls'

type Props = {
  open: boolean
  onClose(): void
  sheetRef: RefObject<HTMLDivElement | null>
  closeRef: RefObject<HTMLButtonElement | null>
}

/** Full-screen player for phones, opened from the bar title. Dialog behavior comes from useSheetDialog in PlayerBar. */
export function PlayerSheet({ open, onClose, sheetRef, closeRef }: Props) {
  const { state, markets, market, setMarket, toggle } = usePlayer()
  if (!open || !market) return null

  const active = isActive(state)
  const title = state.source?.title ?? `Live · ${market.name}`
  const status = statusText(state)
  const artwork = state.source?.kind === 'episode' ? state.source.artwork : undefined

  return createPortal(
    <div ref={sheetRef} className="sheet player-sheet" role="dialog" aria-modal="true" aria-label="Player">
      <div className="sheet__top">
        <h2>Now playing</h2>
        <button ref={closeRef} type="button" className="btn sheet__close" onClick={onClose}>
          <Icon name="close" />
          Close
        </button>
      </div>
      <img className="player-sheet__art" src={artwork ?? '/icons/ccr-logo-blue-bg-512x512.png'} alt="" width={512} height={512} />
      <div className="player-sheet__status">
        <h3>{title}</h3>
        <p aria-live="polite">{status || 'Catholic Community Radio'}</p>
        <SeekControls className="player-sheet__seek" />
      </div>
      <div className="player-sheet__controls">
        <button type="button" className="player-sheet__play" onClick={toggle} aria-label={toggleLabel(state)}>
          <Icon name={active ? 'pause' : 'play'} />
        </button>
        <fieldset className="seg-control">
          <legend className="visually-hidden">Market</legend>
          {markets.map((m) => (
            <label key={m.key}>
              <input
                type="radio"
                name="player-sheet-market"
                value={m.key}
                checked={m.key === market.key}
                onChange={() => setMarket(m.key as MarketKey)}
              />
              <span>{m.name}</span>
            </label>
          ))}
        </fieldset>
        <a className="btn btn--give player-sheet__give" href={DONATE_URL} target="_blank" rel="noopener">
          <Icon name="heart" />
          Give
        </a>
      </div>
    </div>,
    document.body,
  )
}
