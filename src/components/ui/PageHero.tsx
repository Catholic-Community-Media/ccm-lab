import type { ReactNode } from 'react'

/** Interior page opener: navy band with an optional condensed kicker, the page's h1 and an intro line. `aside` sits beside it on desktop (show art, a player). */
export function PageHero({ kicker, title, intro, aside, children }: { kicker?: string; title: string; intro?: ReactNode; aside?: ReactNode; children?: ReactNode }) {
  return (
    <header className={`ui-hero${aside ? ' ui-hero--aside' : ''}`}>
      <div className="ui-container ui-container--wide ui-hero__inner">
        <div className="ui-hero__text">
          {kicker && <p className="ui-kicker">{kicker}</p>}
          <h1>{title}</h1>
          {intro && <div className="ui-hero__intro">{intro}</div>}
          {children}
        </div>
        {aside && <div className="ui-hero__aside">{aside}</div>}
      </div>
    </header>
  )
}
