'use client'
import Link from 'next/link'
import { Icon } from '@/components/icons'
import type { AppLinks } from '@/lib/siteChromeModel'
import { GetApp } from './GetApp'
import { useSheetDialog } from '@/lib/useSheetDialog'
import { useOnNow } from '@/lib/schedule/useOnNow'
import { displayTitle } from './display'
import { DONATE_URL, isActive, toggleLabel } from './labels'
import { OnNow } from './OnNow'
import { BackToLive, MarketToggle } from './MarketToggle'
import { PlayerSheet } from './PlayerSheet'
import { usePlayer } from './PlayerProvider'
import { SeekControls } from './SeekControls'

export function PlayerBar({ variant = 'bar', apps }: { variant?: 'bar' | 'full'; apps?: AppLinks }) {
  const { state, market, station, toggle, stop } = usePlayer()
  const { open: sheetOpen, setOpen: setSheetOpen, close: closeSheet, opener, sheet: sheetEl, initialFocus } = useSheetDialog()
  const { current } = useOnNow(market?.key)
  if (!market) return <div className={`player player--${variant}`}>Live radio isn&apos;t configured yet.</div>

  const active = isActive(state)
  const label = toggleLabel(state)
  const music = station?.kind === 'music' && state.source?.kind !== 'episode' ? station : null
  const title = music ? music.name : displayTitle(state.source, current)
  const artwork = state.source?.kind === 'episode' ? state.source.artwork : music?.artwork
  const backupUrl = state.source?.kind === 'live' ? state.source.backupPlayerUrl : (station ?? market).backupPlayerUrl

  const popOut = () => {
    const win = window.open('/player', 'ccm-player', 'popup,width=380,height=600')
    if (win) stop()
  }

  return (
    <section
      className={`player player--${variant}`}
      aria-label="Radio player"
      data-attempt={state.attempt}
      data-playing={state.status === 'playing' ? 'true' : undefined}
      data-live={state.source?.kind === 'live' && state.status === 'playing' ? 'true' : undefined}
    >
      <button type="button" className="player__toggle" onClick={toggle} aria-label={label}>
        <Icon name={active ? 'pause' : 'play'} />
      </button>
      {artwork ? <img className="player__art" src={artwork} alt="" width={40} height={40} /> : null}
      <div className="player__info">
        {variant === 'bar' ? (
          // Phones: the title opens the full-screen player sheet. Desktop: plain text (CSS hides the button).
          <button
            ref={opener}
            type="button"
            className="player__title-btn"
            aria-label={`Open player: ${title}`}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen(true)}
          >
            <strong className="player__title">
              <span className="player__onair" aria-hidden="true" />
              {title}
            </strong>
          </button>
        ) : null}
        <strong className={variant === 'bar' ? 'player__title player__title--static' : 'player__title'}>
          <span className="player__onair" aria-hidden="true" />
          {title}
        </strong>
        {state.source?.kind !== 'episode' ? <OnNow market={market.key} station={station} /> : null}
        <span className="player__status" aria-live="polite">
          {state.status === 'loading' && 'Connecting…'}
          {state.status === 'reconnecting' && 'Reconnecting…'}
          {state.status === 'failed' && (
            <>
              Can&apos;t reach the stream.{' '}
              <a href={backupUrl} target="_blank" rel="noopener">
                Open backup player
              </a>
            </>
          )}
        </span>
        {variant === 'bar' ? <SeekControls className="player__seek" /> : null}
      </div>
      <BackToLive />
      {/* Station switch, Pop out and Donate: one matching set of pills. */}
      <div className="player__actions">
        <MarketToggle className="player__market" />
        {variant === 'bar' ? (
          // Split pill: Pop out | Get app (Christopher, 2026-11-20).
          <span className="player__split">
            <button type="button" className="player__pill player__popout" onClick={popOut}>
              <Icon name="popout" />
              Pop out
            </button>
            <GetApp apps={apps} />
          </span>
        ) : null}
        {variant === 'bar' ? (
          <Link className="player__pill player__donate" href={DONATE_URL}><Icon name="heart" />Donate</Link>
        ) : (
          // The pop-out player is its own small window; donating opens the site in a new tab.
          <a className="player__pill player__donate" href={DONATE_URL} target="_blank" rel="noopener">
            <Icon name="heart" />
            Donate
          </a>
        )}
      </div>
      {variant === 'bar' ? (
        <PlayerSheet open={sheetOpen} onClose={closeSheet} sheetRef={sheetEl} closeRef={initialFocus} />
      ) : null}
    </section>
  )
}
