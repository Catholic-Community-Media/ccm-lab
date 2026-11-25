import { whereShort } from '@/lib/events/where'
import Link from 'next/link'
import { SectionHeader } from '@/components/ui'
import { formatWhen } from '@/app/(frontend)/events/format'
import type { PublicEvent } from '@/lib/events/publicEvent'
import { COPY, type Occurrence } from '@/lib/events/types'
import './upcoming.css'

export type UpcomingItem = { event: PublicEvent; occ: Occurrence; featured: boolean }

/** Header with a View calendar link, then featured events as cards and the rest as rows. Renders nothing when empty. */
export function UpcomingList({ items, title }: { items: UpcomingItem[]; title?: string }) {
  if (!items.length) return null
  const featured = items.filter((i) => i.featured)
  const rest = items.filter((i) => !i.featured)
  return (
    <section className="upev" aria-label={title || 'Upcoming events'}>
      <SectionHeader title={title || 'Upcoming events'} moreHref="/events" moreLabel="View calendar" />
      {featured.length ? (
        <ul className="upev__cards">
          {featured.map(({ event: e, occ }) => (
            <li key={e.id} className={`upev__card upev__card--${e.kind}`}>
              {e.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="upev__img" src={e.image.url} alt={e.image.alt} width={e.image.width ?? undefined} height={e.image.height ?? undefined} loading="lazy" />
              ) : null}
              <div className="upev__body">
                {e.kind === 'ccm' ? <span className="evbadge">{COPY.badge}</span> : null}
                <h3 className="upev__name"><Link href={e.href}>{e.title}</Link></h3>
                <p className="upev__when">{formatWhen(occ)}</p>
                {e.location || e.city ? <p className="upev__where">{whereShort(e)}</p> : null}
                {e.summary ? <p className="upev__summary">{e.summary}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {rest.length ? (
        <ul className="upev__rows">
          {rest.map(({ event: e, occ }) => (
            <li key={e.id} className={`upev__row upev__row--${e.kind}`}>
              <Link className="upev__rowtitle" href={e.href}>{e.title}</Link>
              <span className="upev__when">{formatWhen(occ)}</span>
              {e.location || e.city ? <span className="upev__where">{whereShort(e)}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
