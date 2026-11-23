'use client'
import { useState, useSyncExternalStore } from 'react'
import { ZeffyEmbed } from '@/components/ZeffyEmbed'
import { Icon } from '@/components/icons'
import { MarketToggle } from '@/player/MarketToggle'
import { usePlayer } from '@/player/PlayerProvider'
import { isActive } from '@/player/labels'
import { money } from '@/lib/pledge/format'
import type { PledgePublic } from '@/lib/pledge/types'
import { LIGHTCAST_LIVE_SRC } from '@/app/(frontend)/watch/WakeUpLive'
import { DriveBox } from './DriveBox'
import './pledge.css'

const PHONE = '(max-width: 47.99rem)'
const subscribe = (cb: () => void) => { const m = window.matchMedia(PHONE); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) }
/** Off air on phones the Zeffy form waits for a tap (spec §5), so the radio page stays light. */
function ZeffyOnTap({ path, title }: { path: string; title: string }) {
  const phone = useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches, () => false)
  const [open, setOpen] = useState(false)
  if (phone && !open) return <button type="button" className="pledge-hero__facade" onClick={() => setOpen(true)}>Open the donation form</button>
  return <ZeffyEmbed path={path} title={title} />
}

const tel = (s: string) => `tel:${s.replace(/[^\d+]/g, '')}`

/** Home hero while a drive runs (spec §5): live = video + Zeffy + Drive box; offAir = radio + Zeffy + "returns …"; ended = Thank You. */
export function PledgeHero({ p, giveHref }: { p: PledgePublic; giveHref: string }) {
  const { state, market, toggle, playLive } = usePlayer()
  const d = p.drive!
  const phone = (market?.key === 'nola' ? d.phones.nola : d.phones.br) ?? d.phones.br
  const give = d.zeffyPath ? <div className="pledge-hero__zeffy"><ZeffyEmbed path={d.zeffyPath} title={`${d.name} donation form`} /></div>
    : <a className="home-hero__btn home-hero__btn--give" href={giveHref}><span className="home-hero__disc" aria-hidden="true"><Icon name="heart" /></span><span className="home-hero__label">Give now</span></a>
  const call = phone ? <a className="pledge-hero__call" href={tel(phone)}>Call {phone}</a> : null

  if (p.state === 'ended') return (
    <section className="pledge-hero pledge-hero--thanks" aria-labelledby="pledge-hero-title">
      <h1 id="pledge-hero-title">Thank you!</h1>
      <p className="pledge-hero__total">Together we gave <strong>{money(d.total)}</strong> to {d.name}.</p>
      <a className="home-hero__btn home-hero__btn--give" href={giveHref}><span className="home-hero__label">Still want to give?</span></a>
    </section>
  )
  if (p.state === 'live') return (
    <section className="pledge-hero pledge-hero--live" aria-labelledby="pledge-hero-title" data-testid="pledge-hero-live">
      <div className="pledge-hero__video">
        <h1 id="pledge-hero-title" className="pledge-hero__sr">{d.name} Pledge Drive — live</h1>
        <div className="embed embed--video"><iframe src={LIGHTCAST_LIVE_SRC} title="Pledge drive live" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen loading="eager" referrerPolicy="no-referrer-when-downgrade" /></div>
        {d.zeffyPath ? null : <div className="pledge-hero__actions">{call}{give}</div>}
        <DriveBox p={p} />
      </div>
      {/* "Live now" is already on the banner; the side column is the Zeffy form with Call under it (Christopher, 2026-11-23). */}
      {d.zeffyPath ? <div className="pledge-hero__side">{give}{call}</div> : null}
    </section>
  )
  const playing = isActive(state) && state.source?.kind === 'live'
  return (
    <section className="pledge-hero pledge-hero--off" aria-labelledby="pledge-hero-title" data-testid="pledge-hero-off">
      <div className="pledge-hero__radio">
        <p className="home-hero__onair">On air</p>
        <MarketToggle radioOnly />
        <h1 id="pledge-hero-title">{d.name} Pledge Drive</h1>
        {p.next ? <p className="pledge-hero__next" data-testid="pledge-next">{p.next.label}</p> : null}
        <button type="button" className="home-hero__btn home-hero__btn--play" onClick={playing ? toggle : playLive}>
          <span className="home-hero__disc" aria-hidden="true"><Icon name={playing ? 'pause' : 'play'} /></span>
          <span className="home-hero__label">{playing ? 'Pause live radio' : 'Play live radio'}</span>
        </button>
        {d.zeffyPath ? null : call}
        <DriveBox p={p} />
      </div>
      {/* Same layout as live: Zeffy form with Call under it, filling to the Drive box bottom. */}
      {d.zeffyPath ? <div className="pledge-hero__side"><div className="pledge-hero__zeffy"><ZeffyOnTap path={d.zeffyPath} title={`${d.name} donation form`} /></div>{call}</div> : give}
    </section>
  )
}
