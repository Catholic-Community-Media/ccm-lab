import { whereShort } from '@/lib/events/where'
import Link from 'next/link'
import type { CalendarItem } from '@/lib/events/queries'
import { chicagoParts, formatChicagoTime } from '@/lib/schedule/chicago'
import { COPY } from '@/lib/events/types'
import { EventEditLink } from '@/components/events/EventEditLink'

const dayHeading = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'long', month: 'long', day: 'numeric' })

/** Grouped by date (Chicago). What search engines read, and the default view on /events. */
export function EventsList({ items, empty = 'No events this month.' }: { items: CalendarItem[]; empty?: string }) {
  if (!items.length) return <p className="evlist__empty muted">{empty}</p>
  const groups = new Map<string, CalendarItem[]>()
  for (const it of items) {
    const d = chicagoParts(Date.parse(it.start)).ymd
    groups.set(d, [...(groups.get(d) ?? []), it])
  }
  return (
    <div className="evlist">
      {[...groups].map(([d, rows]) => (
        <section key={d} className="evlist__day" aria-labelledby={`evday-${d}`}>
          <h2 id={`evday-${d}`} className="evlist__date">{dayHeading.format(Date.parse(rows[0].start))}</h2>
          <ul>
            {rows.map((r) => (
              <li key={`${r.id}:${r.occurrenceDate}`} className={`evrow evrow--${r.kind}`}>
                <span className="evrow__time">{r.allDay ? 'All day' : formatChicagoTime(Date.parse(r.start))}</span>
                <span className="evrow__main">
                  <Link className="evrow__title" href={r.href}>{r.title}</Link>
                  {r.kind === 'ccm' ? <span className="evbadge">{COPY.badge}</span> : null}
                  {r.location || r.city ? <span className="evrow__where">{whereShort(r)}</span> : null}
                  <EventEditLink id={r.id} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
