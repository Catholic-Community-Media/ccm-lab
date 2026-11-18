import Link from 'next/link'
import type { Kind } from '@/lib/events/types'
import { eventsHref, KindChips } from './KindChips'
import { SyncMenu } from './SyncMenu'

/** Shared by /events (list) and /calendar (month): heading, chips, List/Month switch, submit, sync and print. */
export function EventsHeader({ path, kind, month, siteUrl }: { path: '/events' | '/calendar'; kind: Kind | null; month: string; siteUrl: string }) {
  const k = kind ? `&kind=${kind}` : ''
  return (
    <header className="evhead">
      <div className="evhead__top">
        <h1>Events</h1>
        <Link className="btn btn--brand" href="/events/submit">Submit an event</Link>
      </div>
      <div className="evhead__controls">
        <KindChips path={path} kind={kind} month={month} />
        <nav className="evswitch" aria-label="View">
          <Link data-keep-month href={eventsHref('/events', { kind, month })} aria-current={path === '/events' ? 'page' : undefined}>List</Link>
          <Link data-keep-month href={eventsHref('/calendar', { kind, month })} aria-current={path === '/calendar' ? 'page' : undefined}>Month</Link>
        </nav>
      </div>
      <div className="evhead__tools">
        <SyncMenu siteUrl={siteUrl} kind={kind} />
        <a data-keep-month className="evhead__link" href={`/events/print?view=month&month=${month}${k}`}>Print calendar</a>
        <a className="evhead__link" href={`/events/print?view=list${k}`}>Print event list</a>
      </div>
    </header>
  )
}
