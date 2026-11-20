'use client'
import Link from 'next/link'
import { Icon } from '@/components/icons'
import { Button, Chip } from '@/components/ui'
import { useOnNow } from '@/lib/schedule/useOnNow'
import { isActive, toggleLabel } from '@/player/labels'
import { usePlayer } from '@/player/PlayerProvider'
import { WakeUpLive } from '../watch/WakeUpLive'

const timeFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' })

/** Home hero (spec §6b, Option B): what's on now, Play live radio and Give now side by side. Wake Up! video joins it while it airs. */
export function HomeHero({ giveHref }: { giveHref: string }) {
  const { state, market, toggle, playLive } = usePlayer()
  const { current, next } = useOnNow(market?.key)
  const active = isActive(state)
  const playing = active && state.source?.kind === 'live'
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <div className="ui-container ui-container--wide home-hero__inner">
        <div className="home-hero__text">
          <p className="ui-kicker">{current ? 'Live now' : 'Catholic Community Media'}</p>
          <h1 id="home-hero-title">{current?.title ?? 'Catholic radio for South Louisiana'}</h1>
          {current && (
            <p className="home-hero__meta">
              Until {timeFmt.format(current.end)}
              {current.host ? ` · ${current.host}` : ''}
            </p>
          )}
          {next && <p className="home-hero__next">Up next: {next.title} at {timeFmt.format(next.start)}</p>}
          <div className="home-hero__actions">
            <Button size="lg" variant="live" onClick={playing ? toggle : playLive}>
              <Icon name={playing ? 'pause' : 'play'} />
              {playing ? toggleLabel(state) : 'Play live radio'}
            </Button>
            <Button size="lg" variant="give" href={giveHref}>
              Give now
            </Button>
          </div>
          {market && (
            <p className="home-hero__station">
              <Chip kind="category">{market.name}</Chip> <Link href="/listen">Other stations and frequencies</Link>
            </p>
          )}
        </div>
        {current?.video && (
          <div className="home-hero__video">
            <WakeUpLive />
          </div>
        )}
      </div>
    </section>
  )
}
