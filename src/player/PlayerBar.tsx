'use client'
import { useId } from 'react'
import { Icon } from '@/components/icons'
import type { MarketKey } from '@/lib/markets'
import { useSheetDialog } from '@/lib/useSheetDialog'
import { DONATE_URL, isActive, toggleLabel } from './labels'
import { PlayerSheet } from './PlayerSheet'
import { usePlayer } from './PlayerProvider'
import { SeekControls } from './SeekControls'

export function PlayerBar({ variant = 'bar' }: { variant?: 'bar' | 'full' }) {
  const { state, markets, market, setMarket, toggle, stop } = usePlayer()
  const sheet = useSheetDialog()
  const marketId = useId()
  if (!market) return <div className={`player player--${variant}`}>Live radio isn&apos;t configured yet.</div>

  const active = isActive(state)
  const label = toggleLabel(state)
  const title = state.source?.title ?? `Live · ${market.name}`
  const artwork = state.source?.kind === 'episode' ? state.source.artwork : undefined
  const backupUrl = state.source?.kind === 'live' ? state.source.backupPlayerUrl : market.backupPlayerUrl

  const popOut = () => {
    const win = window.open('/player', 'ccm-player', 'popup,width=380,height=600')
    if (win) stop()
  }

  return (
    <section className={`player player--${variant}`} aria-label="Radio player" data-attempt={state.attempt}>
      <button type="button" className="player__toggle" onClick={toggle} aria-label={label}>
        <Icon name={active ? 'pause' : 'play'} />
      </button>
      {artwork ? <img className="player__art" src={artwork} alt="" width={40} height={40} /> : null}
      <div className="player__info">
        {variant === 'bar' ? (
          // Phones: the title opens the full-screen player sheet. Desktop: plain text (CSS hides the button).
          <button
            ref={sheet.opener}
            type="button"
            className="player__title-btn"
            aria-label={`Open player: ${title}`}
            aria-haspopup="dialog"
            aria-expanded={sheet.open}
            onClick={() => sheet.setOpen(true)}
          >
            <strong className="player__title">{title}</strong>
          </button>
        ) : null}
        <strong className={variant === 'bar' ? 'player__title player__title--static' : 'player__title'}>{title}</strong>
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
      <div className="player__market">
        {/* Not wrapped: a wrapping label would fold the selected option into the name ("Market Baton Rouge"). */}
        <label htmlFor={marketId} className="visually-hidden">
          Market
        </label>
        <select id={marketId} value={market.key} onChange={(e) => setMarket(e.target.value as MarketKey)}>
          {markets.map((m) => (
            <option key={m.key} value={m.key}>
              {m.name}
            </option>
          ))}
        </select>
      </div>
      {variant === 'bar' ? (
        <button type="button" className="player__popout" onClick={popOut}>
          Pop out
        </button>
      ) : null}
      <a className="player__donate" href={DONATE_URL} target="_blank" rel="noopener">
        Donate
      </a>
      {variant === 'bar' ? (
        <PlayerSheet open={sheet.open} onClose={sheet.close} sheetRef={sheet.sheet} closeRef={sheet.initialFocus} />
      ) : null}
    </section>
  )
}
