'use client'
import Link from 'next/link'
import { Icon } from '@/components/icons'
import { useOnNow } from '@/lib/schedule/useOnNow'
import { isActive } from '@/player/labels'
import { MarketToggle } from '@/player/MarketToggle'
import { usePlayer } from '@/player/PlayerProvider'
import { PledgeHero } from '@/components/pledge/PledgeHero'
import { usePledge } from '@/components/pledge/PledgeProvider'
import type { HeroCopy } from '@/lib/siteChromeModel'
import { WakeUpLive } from '../watch/WakeUpLive'

export type ShowArt = { src: string; wide: boolean }

const timeFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' })

/** Home hero (Penpot "Home · Desktop 1440", spec §6b Option B): on-air card with the station switch, Play live radio and Give now; Wake Up! video takes the art slot while it airs. */
export function HomeHero({ giveHref, copy, showArt }: { giveHref: string; copy: HeroCopy; showArt: Record<string, ShowArt> }) {
  const { state, market, toggle, playLive } = usePlayer()
  const { current } = useOnNow(market?.key)
  const playing = isActive(state) && state.source?.kind === 'live'
  const pledge = usePledge()
  // The show on air's artwork (Shows → Artwork); the CCM logo when it has none.
  const art = current?.showSlug ? showArt[current.showSlug] : undefined
  // A pledge drive takes the hero over (spec §5); hooks above stay unconditional.
  if (pledge && pledge.state !== 'off' && pledge.drive) return <PledgeHero p={pledge} giveHref={giveHref} />
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <div className="home-hero__text">
        <p className="home-hero__onair">{copy.kicker}</p>
        <MarketToggle radioOnly />
        <h1 id="home-hero-title">{copy.headline}</h1>
        {current && (
          <p className="home-hero__meta">
            {current.title}
            {current.host ? ` with ${current.host}` : ''} until {timeFmt.format(current.end)}.
          </p>
        )}
        <div className="home-hero__actions">
          <button type="button" className="home-hero__btn home-hero__btn--play" onClick={playing ? toggle : playLive}>
            <span className="home-hero__disc" aria-hidden="true"><Icon name={playing ? 'pause' : 'play'} /></span>
            <span className="home-hero__label">
              {playing ? 'Pause live radio' : 'Play live radio'}
              {market?.frequencies[0] && <small>{market.frequencies[0]}</small>}
            </span>
          </button>
          <Link className="home-hero__btn home-hero__btn--give" href={giveHref}>
            <span className="home-hero__disc" aria-hidden="true"><Icon name="heart" /></span>
            <span className="home-hero__label">
              Give now
              <small>{copy.giveNote}</small>
            </span>
          </Link>
        </div>
      </div>
      <div className="home-hero__art">
        {current?.video ? (
          <WakeUpLive />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={art?.src ?? 'logo'}
            className={art?.wide ? 'home-hero__show home-hero__show--wide' : art ? 'home-hero__show' : undefined}
            src={art?.src ?? '/icons/ccr-logo-blue-bg-512x512.png'}
            alt={art && current ? `${current.title} show art` : ''}
            width={art?.wide ? 1900 : 512} height={art?.wide ? 700 : 512}
          />
        )}
      </div>
    </section>
  )
}
