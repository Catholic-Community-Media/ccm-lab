import Link from 'next/link'
import { formatChicagoTime } from '@/lib/schedule/chicago'
import type { SegmentJSON } from '@/lib/schedule/types'
import type { DayColumn } from '@/lib/schedule/week'
import './schedule.css'

const SOURCE_LABEL = { ewtn: 'EWTN', local: 'Local', override: 'One-off' } as const

export function ScheduleItem({ s, editLinks }: { s: SegmentJSON; editLinks?: boolean }) {
  const time = formatChicagoTime(Date.parse(s.start))
  const title = s.showSlug && !editLinks ? <Link href={`/shows/${s.showSlug}`}>{s.title}</Link> : s.title
  const edit = editLinks && s.refId ? `/admin/collections/${s.source === 'override' ? 'scheduleOverrides' : 'scheduleSlots'}/${s.refId}` : undefined
  return (
    <li className="sched__item" data-source={s.source}>
      <time dateTime={s.start}>{time}</time>
      <span className="sched__title">
        {edit ? <a href={edit}>{s.title}</a> : title}
        {s.airing === 'live' ? <span className="sched__chip">Live</span> : null}
        {s.estimated ? <span className="sched__chip sched__chip--muted" title="EWTN hasn’t published this week yet; based on last week">Est.</span> : null}
      </span>
      {s.host ? <span className="sched__host">{s.host}</span> : null}
      <span className="visually-hidden">{SOURCE_LABEL[s.source]}</span>
    </li>
  )
}

export function WeekGrid({ days, editLinks }: { days: DayColumn[]; editLinks?: boolean }) {
  return (
    <div className="sched__week">
      {days.map((d) => (
        <section key={d.ymd} className="sched__day" aria-label={d.label} data-today={d.isToday || undefined}>
          <h3>{d.isToday ? `Today · ${d.label}` : d.label}</h3>
          <ol className="sched__list">
            {d.segments.map((s) => (
              <ScheduleItem key={`${s.start}-${s.title}`} s={s} editLinks={editLinks} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

export function Legend() {
  return (
    <ul className="sched__legend" aria-label="Key">
      <li data-source="ewtn">EWTN</li>
      <li data-source="local">Local</li>
      <li data-source="override">One-off</li>
    </ul>
  )
}
