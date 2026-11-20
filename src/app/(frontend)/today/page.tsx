import type { Metadata } from 'next'
import { TodayCard } from '@/components/liturgy/TodayCard'
import { TodayMonth } from '@/components/liturgy/TodayMonth'
import { getToday } from '@/lib/liturgy/queries'
import { chicagoToday } from '@/lib/schedule/chicago'
import { usccbReadingsUrl } from '@/lib/news/reflection'
import { Container, PageHero } from '@/components/ui'

export const revalidate = 1800
export const metadata: Metadata = { title: 'Today in the Church — Catholic Community Media', description: 'Today’s celebration, season and readings, and the liturgical calendar.' }

export default async function TodayPage() {
  const today = await getToday()
  const ymd = chicagoToday()
  return (
    <main className="today">
      <PageHero kicker="Liturgical calendar" title="Today in the Church" />
      <Container width="wide">
      <TodayCard day={today} variant="hero" heading="Today" />
      <h2>Liturgical calendar</h2>
      <TodayMonth month={ymd.slice(0, 7)} />
      <noscript><p><a href={usccbReadingsUrl(ymd)}>Read today’s readings at USCCB</a></p></noscript>
      <p className="muted">U.S. calendar (romcal). Local feasts of the Province of New Orleans and the Diocese of Baton Rouge are listed alongside.</p>
      </Container>
    </main>
  )
}
