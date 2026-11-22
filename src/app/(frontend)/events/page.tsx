import Link from 'next/link'
import { getRange } from '@/lib/events/queries'
import { chicagoToday, chicagoWallToUtc } from '@/lib/schedule/chicago'
import { EventsHeader } from './EventsHeader'
import { EventsList } from './EventsList'
import { eventsHref } from './KindChips'
import { monthBounds } from './format'
import { kindParam, siteUrl } from './params'
import './events.css'
import { Container } from '@/components/ui'

export const metadata = { title: 'Events — Catholic Community Media' }


/** /events = the list (decision 10: same address as eCatholic and the on-air promos). /calendar is the month grid. */
export default async function EventsPage({ searchParams }: { searchParams: Promise<{ kind?: string; month?: string }> }) {
  const sp = await searchParams
  const kind = kindParam(sp.kind)
  const m = monthBounds(sp.month ?? null, chicagoToday())
  const items = await getRange(chicagoWallToUtc(m.from, 0), chicagoWallToUtc(m.to, 0), kind)
  return (
    <main className="events">
      <EventsHeader path="/events" kind={kind} month={m.ym} siteUrl={siteUrl()} />
      <Container>
      <nav className="evmonthnav" aria-label="Month">
        <Link href={eventsHref('/events', { kind, month: m.prev })} aria-label="Previous month">‹</Link>
        <h2 className="evmonthnav__label">{m.label}</h2>
        <Link href={eventsHref('/events', { kind, month: m.next })} aria-label="Next month">›</Link>
      </nav>
      <EventsList items={items} />
      </Container>
    </main>
  )
}
