import Link from 'next/link'
import type { ScheduleMarket } from '@/lib/schedule/types'

export type ScheduleViewMode = 'day' | 'grid'

export const scheduleHref = (market: ScheduleMarket, view: ScheduleViewMode) => `/schedule?market=${market}${view === 'grid' ? '&view=grid' : ''}`

/** By day | Weekly grid. Shown only on screens ≥ 768 px (guide.css); the state lives in ?view=grid. */
export function ViewSwitch({ market, view }: { market: ScheduleMarket; view: ScheduleViewMode }) {
  return (
    <nav className="seg-control seg-control--links view-switch" aria-label="View">
      <Link href={scheduleHref(market, 'day')} aria-current={view === 'day' ? 'page' : undefined}>By day</Link>
      <Link href={scheduleHref(market, 'grid')} aria-current={view === 'grid' ? 'page' : undefined}>Weekly grid</Link>
    </nav>
  )
}
