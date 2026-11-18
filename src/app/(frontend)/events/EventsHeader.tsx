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
          <Link data-keep-month href={eventsHref('/events', { kind, month })} aria-current={path === '/events' ? 'page' : undefined}>
            <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            List
          </Link>
          <Link data-keep-month href={eventsHref('/calendar', { kind, month })} aria-current={path === '/calendar' ? 'page' : undefined}>
            <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18"><rect x="2.5" y="3.5" width="15" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M2.5 8h15M7.5 8v9.5M12.5 8v9.5M2.5 12.75h15" stroke="currentColor" strokeWidth="1.4" /></svg>
            Month
          </Link>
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
