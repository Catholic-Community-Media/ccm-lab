import { getMarkets } from '@/lib/getMarkets'
import { addDays, chicagoParts, chicagoWallToUtc } from '@/lib/schedule/chicago'
import { getSchedule } from '@/lib/schedule/queries'
import { toJSON } from '@/lib/schedule/resolve'
import type { ScheduleMarket } from '@/lib/schedule/types'
import { Legend, WeekGrid } from '@/components/schedule/WeekGrid'
import { buildWeek } from '@/lib/schedule/week'
import { MarketTabs } from './MarketTabs'

export const metadata = { title: 'Schedule — Catholic Community Media' }
export const revalidate = 900

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ market?: string }> }) {
  const { market: m } = await searchParams
  const market: ScheduleMarket = m === 'nola' ? 'nola' : 'br'
  const markets = (await getMarkets()).map((x) => ({ key: x.key, name: x.name }))
  const today = chicagoParts(Date.now()).ymd
  const from = chicagoWallToUtc(today, 0)
  const to = chicagoWallToUtc(addDays(today, 7), 0)
  const segments = (await getSchedule(market, from, to)).map(toJSON)
  const days = buildWeek(segments, today, today)
  const name = markets.find((x) => x.key === market)?.name ?? ''
  return (
    <main className="page schedule">
      <h1>Schedule</h1>
      <p className="muted">All times Central. {name} programming for the next seven days.</p>
      <MarketTabs current={market} markets={markets} />
      <Legend />
      <WeekGrid days={days} />
    </main>
  )
}
