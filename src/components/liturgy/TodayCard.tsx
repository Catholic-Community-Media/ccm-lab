import Link from 'next/link'
import { seasonVars } from '@/lib/liturgy/colors'
import type { DayInfo } from '@/lib/liturgy/types'
import { DayDetails, DayHead } from './DayDetails'
import './today.css'

/** "Today in the Church": a tile (Home, Puck module) or the /today header. Renders nothing if romcal had no day. */
export function TodayCard({ day, variant = 'tile', heading = 'Today in the Church' }: { day: DayInfo | null; variant?: 'tile' | 'hero'; heading?: string }) {
  if (!day) return null
  const date = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${day.date}T12:00:00Z`))
  return (
    <section className={`today-card today-card--${variant}`} style={seasonVars(day.color)} aria-label={heading}>
      <div className="today-card__head">
        <p className="today-card__eyebrow">{heading} · <time dateTime={day.date}>{date}</time></p>
        <DayHead day={day} heading={variant === 'hero' ? 'h2' : 'h3'} chip={false} />
      </div>
      <div className="today-card__body">
        <DayDetails day={day} head="none" />
        {variant === 'tile' ? <p className="today-card__more"><Link href="/today">Liturgical calendar →</Link></p> : null}
      </div>
    </section>
  )
}
