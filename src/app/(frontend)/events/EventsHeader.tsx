import Link from 'next/link'
import type { Kind } from '@/lib/events/types'
import { eventsHref, KindChips } from './KindChips'
import { CalendarMenu } from './CalendarMenu'
import { Button, Container, PageHero } from '@/components/ui'

/** Shared by /events (list) and /calendar (month): heading, chips, List/Month switch, submit, and the sync/print menu. */
export function EventsHeader({ path, kind, month, siteUrl }: { path: '/events' | '/calendar'; kind: Kind | null; month: string; siteUrl: string }) {
  return (
    <>
      <PageHero kicker="Community calendar" title="Events" intro={<p>Parish, diocesan and Catholic Community Media events across South Louisiana.</p>}>
        <p className="evhead__submit">
          <Button href="/events/submit" variant="give">Submit an event</Button>
        </p>
      </PageHero>
      <Container>
      <div className="evhead evhead__controls">
        <KindChips path={path} kind={kind} month={month} />
        <div className="evhead__view">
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
          <CalendarMenu siteUrl={siteUrl} kind={kind} month={month} />
        </div>
      </div>
      </Container>
    </>
  )
}
