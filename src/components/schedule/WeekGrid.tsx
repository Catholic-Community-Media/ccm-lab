import Link from 'next/link'
import { formatChicagoTime } from '@/lib/schedule/chicago'
import { overridePrefill } from '@/lib/schedule/overridePrefill'
import type { ScheduleMarket, SegmentJSON } from '@/lib/schedule/types'
import type { DayColumn } from '@/lib/schedule/week'
import { SPECIAL } from '@/lib/schedule/labels'
import './schedule.css'

const SOURCE_LABEL = { ewtn: 'EWTN', local: 'Local', override: SPECIAL.singular } as const

export function ScheduleItem({ s, editLinks, market, editableIds }: { s: SegmentJSON; editLinks?: boolean; market?: ScheduleMarket; editableIds?: readonly string[] }) {
  const time = formatChicagoTime(Date.parse(s.start))
  const title = s.showSlug && !editLinks ? <Link href={`/shows/${s.showSlug}`}>{s.title}</Link> : s.title
  // Legacy scheduleSlots rows (until they are moved) have refIds the editor doesn't know: plain text, not a dead button.
  const editable = editLinks && s.source === 'local' && s.refId && (!editableIds || editableIds.includes(s.refId))
  const editOverride = editLinks && s.source === 'override' && s.refId ? `/admin/collections/scheduleOverrides/${s.refId}` : undefined
  return (
    <li className="sched__item" data-source={s.source}>
      <time dateTime={s.start}>{time}</time>
      <span className="sched__title">
        {editable ? <button type="button" className="sched__edit" data-airtime={s.refId}>{s.title}</button> : editOverride ? <a href={editOverride}>{s.title}</a> : title}
        {editLinks && s.source === 'ewtn' && !s.refId && market ? (
          <a className="sched__override" href={`/admin/collections/scheduleOverrides/create?${overridePrefill(s, market)}`} aria-label={`Override ${s.title} at ${time}`}>Override</a>
        ) : null}
        {s.airing === 'live' ? <span className="sched__chip">Live</span> : null}
        {s.estimated ? <span className="sched__chip sched__chip--muted" title="EWTN hasn’t published this week yet; based on last week">Est.</span> : null}
      </span>
      {s.host ? <span className="sched__host">{s.host}</span> : null}
      <span className="visually-hidden">{SOURCE_LABEL[s.source]}</span>
    </li>
  )
}

export function WeekGrid({ days, editLinks, market, editableIds }: { days: DayColumn[]; editLinks?: boolean; market?: ScheduleMarket; editableIds?: readonly string[] }) {
  return (
    <div className="sched__week">
      {days.map((d) => (
        <section key={d.ymd} className="sched__day" aria-label={d.label} data-today={d.isToday || undefined}>
          <h2>{d.isToday ? `Today · ${d.label}` : d.label}</h2>
          <ol className="sched__list">
            {d.segments.map((s) => (
              <ScheduleItem key={`${s.start}-${s.title}`} s={s} editLinks={editLinks} market={market} editableIds={editableIds} />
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
      <li data-source="override">{SPECIAL.plural}</li>
    </ul>
  )
}
