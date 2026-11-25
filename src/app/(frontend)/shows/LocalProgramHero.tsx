import Image from 'next/image'
import type { ReactNode } from 'react'
import { EmbedFacade } from '@/components/EmbedFacade'

type Props = { kicker: string; title: string; hosts?: string; description?: string; banner?: string; player: { src: string; title: string; label: string; poster?: string[] } | null; children?: ReactNode }

/** Flagship local show opener: full-bleed banner under a navy scrim, text left, click-to-load player right (stacks on phones). */
export function LocalProgramHero({ kicker, title, hosts, description, banner, player, children }: Props) {
  return (
    <header className={`local-hero${player ? ' local-hero--player' : ''}`}>
      {banner ? <Image className="local-hero__bg" src={banner} alt="" fill priority sizes="100vw" /> : null}
      <div className="ui-container ui-container--wide local-hero__inner">
        <div className="local-hero__text">
          <p className="ui-kicker">{kicker}</p>
          <h1>{title}</h1>
          {hosts ? <p className="show__hosts">{hosts}</p> : null}
          {description ? <p className="local-hero__desc">{description}</p> : null}
          {children}
        </div>
        {player ? <div className="local-hero__player"><EmbedFacade src={player.src} title={player.title} label={player.label} poster={player.poster} /></div> : null}
      </div>
    </header>
  )
}
