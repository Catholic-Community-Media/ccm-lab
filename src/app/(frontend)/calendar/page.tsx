import { chicagoToday } from '@/lib/schedule/chicago'
import { EventsHeader } from '../events/EventsHeader'
import { EventsMonth } from '../events/EventsMonth'
import { kindParam, siteUrl } from '../events/params'
import { monthBounds } from '../events/format'
import '../events/events.css'
import { Container } from '@/components/ui'

export const metadata = { title: 'Events calendar — Catholic Community Media' }

/** /calendar = the month grid, always (decision 10). Shares its parts with /events. */
export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ kind?: string; month?: string }> }) {
  const sp = await searchParams
  const kind = kindParam(sp.kind)
  const m = monthBounds(sp.month ?? null, chicagoToday())
  return (
    <main className="events events--month">
      <EventsHeader path="/calendar" kind={kind} month={m.ym} siteUrl={siteUrl()} />
      <Container>
      <EventsMonth key={kind ?? 'all'} month={m.ym} kind={kind} />
      <noscript><p><a href={`/events?month=${m.ym}`}>See this month as a list</a></p></noscript>
      </Container>
    </main>
  )
}
