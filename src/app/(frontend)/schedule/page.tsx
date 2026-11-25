import { getMarkets } from '@/lib/getMarkets'
import { OnAirMarker } from '@/components/schedule/OnAirMarker'
import { ScheduleCarousel } from '@/components/schedule/ScheduleCarousel'
import { Legend, WeekGrid } from '@/components/schedule/WeekGrid'
import { addDays, chicagoToday, chicagoWallToUtc } from '@/lib/schedule/chicago'
import { getGuideData } from '@/lib/schedule/guideQuery'
import { getSchedule } from '@/lib/schedule/queries'
import { toJSON } from '@/lib/schedule/resolve'
import { longDateLabel } from '@/lib/schedule/typicalWeek'
import type { ScheduleMarket } from '@/lib/schedule/types'
import { buildWeek } from '@/lib/schedule/week'
import { buildWeekGrid } from '@/lib/schedule/weekGrid'
import { MarketTabs } from './MarketTabs'
import { ProgramGuide } from './ProgramGuide'
import { ViewSwitch, type ScheduleViewMode } from './ViewSwitch'
import { Container, PageHero } from '@/components/ui'

export const metadata = { title: 'Schedule — Catholic Community Media' }

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ market?: string; view?: string }> }) {
  const { market: m, view: v } = await searchParams
  const market: ScheduleMarket = m === 'nola' ? 'nola' : 'br'
  const view: ScheduleViewMode = v === 'grid' ? 'grid' : 'day'
  const all = await getMarkets()
  const markets = all.map((x) => ({ key: x.key, name: x.name }))
  const current = all.find((x) => x.key === market)
  const name = current?.name ?? ''
  const today = chicagoToday()
  const from = chicagoWallToUtc(today, 0)
  const to = chicagoWallToUtc(addDays(today, 7), 0)
  const [resolved, guide] = await Promise.all([getSchedule(market, from, to), getGuideData(market, today)])
  const days = buildWeek(resolved.map(toJSON), today, today)
  return (
    <main className="schedule" data-view={view}>
      <PageHero kicker="On the air" title="Schedule" />
      <Container>
      <div className="schedule__controls">
        <MarketTabs current={market} markets={markets} view={view} />
        <ViewSwitch market={market} view={view} />
      </div>
      <div className="schedule__day">
        <p className="muted">All times Central. {name} programming for the next seven days.</p>
        <Legend />
        <ScheduleCarousel><WeekGrid days={days} /></ScheduleCarousel>
        <OnAirMarker scope=".schedule__day" />
      </div>
      <ProgramGuide
        grid={buildWeekGrid(guide.segments)}
        specials={guide.specials}
        weekLabel={guide.weekLabel}
        marketName={name}
        frequencies={current?.frequencies ?? []}
        printedOn={longDateLabel(today)}
      />
      </Container>
    </main>
  )
}
