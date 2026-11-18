import Link from 'next/link'
import type { ScheduleMarket } from '@/lib/schedule/types'
import { scheduleHref, type ScheduleViewMode } from './ViewSwitch'

export function MarketTabs({ current, markets, view = 'day' }: { current: ScheduleMarket; markets: { key: ScheduleMarket; name: string }[]; view?: ScheduleViewMode }) {
  return (
    <nav className="seg-control seg-control--links" aria-label="Market">
      {markets.map((m) => (
        <Link key={m.key} href={scheduleHref(m.key, view)} aria-current={m.key === current ? 'page' : undefined}>
          {m.name}
        </Link>
      ))}
    </nav>
  )
}
