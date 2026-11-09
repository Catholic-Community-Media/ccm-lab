import Link from 'next/link'
import type { ScheduleMarket } from '@/lib/schedule/types'

export function MarketTabs({ current, markets }: { current: ScheduleMarket; markets: { key: ScheduleMarket; name: string }[] }) {
  return (
    <nav className="seg-control seg-control--links" aria-label="Market">
      {markets.map((m) => (
        <Link key={m.key} href={`/schedule?market=${m.key}`} aria-current={m.key === current ? 'page' : undefined}>
          {m.name}
        </Link>
      ))}
    </nav>
  )
}
