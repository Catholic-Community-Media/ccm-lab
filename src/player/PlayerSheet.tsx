'use client'
import Link from 'next/link'

import type { RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@/components/icons'
import { useOnNow } from '@/lib/schedule/useOnNow'
import { displayTitle } from './display'
import { DONATE_URL, isActive, statusText, toggleLabel } from './labels'
import { OnNow } from './OnNow'
import { BackToLive, MarketToggle } from './MarketToggle'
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
  const { state, market, station, toggle } = usePlayer()
  const { current } = useOnNow(market?.key)
  if (!open || !market) return null

  const active = isActive(state)
  const music = station?.kind === 'music' && state.source?.kind !== 'episode' ? station : null
  const title = music ? music.name : displayTitle(state.source, current)
  const status = statusText(state)
  const artwork = state.source?.kind === 'episode' ? state.source.artwork : music?.artwork

  return createPortal(
    <div
      ref={sheetRef}
      className="sheet player-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Player"
      data-playing={state.status === 'playing' ? 'true' : undefined}
      data-live={state.source?.kind === 'live' && state.status === 'playing' ? 'true' : undefined}
    >
      <div className="sheet__top">
        <h2>Now playing</h2>
        <button ref={closeRef} type="button" className="btn sheet__close" onClick={onClose}>
          <Icon name="close" />
          Close
        </button>
      </div>
      <img className="player-sheet__art" src={artwork ?? '/icons/ccr-logo-blue-bg-512x512.png'} alt="" width={512} height={512} />
      <div className="player-sheet__status">
        <h3>
          <span className="player__onair" aria-hidden="true" />
          {title}
        </h3>
        {state.source?.kind !== 'episode' ? <OnNow market={market.key} station={station} /> : null}
        <p aria-live="polite">{status || 'Catholic Community Radio'}</p>
        <SeekControls className="player-sheet__seek" />
        <BackToLive />
      </div>
      <div className="player-sheet__controls">
        <button type="button" className="player-sheet__play" onClick={toggle} aria-label={toggleLabel(state)}>
          <Icon name={active ? 'pause' : 'play'} />
        </button>
        <MarketToggle />
        <Link className="btn btn--give player-sheet__give" href={DONATE_URL} onClick={onClose}>
          <Icon name="heart" />
          Give
        </Link>
      </div>
    </div>,
    document.body,
  )
}
