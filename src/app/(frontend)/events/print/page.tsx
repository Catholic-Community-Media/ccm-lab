import { getRange, type CalendarItem } from '@/lib/events/queries'
import { addDays, chicagoParts, chicagoToday, chicagoWallToUtc, formatChicagoTime, weekdayOf } from '@/lib/schedule/chicago'
import { EventsList } from '../EventsList'
import { monthBounds } from '../format'
import { kindParam } from '../params'
import { PrintNow } from './PrintNow'
import '../events.css'
import './print.css'

export const metadata = { title: 'Print events — Catholic Community Media', robots: { index: false } }

const KIND_LABEL = { ccm: 'Catholic Community Media events', community: 'Community events' } as const
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const PER_CELL = 6
const longDate = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'long', day: 'numeric', year: 'numeric' })

/** Each day an item shows on: timed events on their start day, all-day events on every day they cover (end is exclusive). */
function byDay(items: CalendarItem[]): Map<string, CalendarItem[]> {
  const out = new Map<string, CalendarItem[]>()
  const add = (d: string, it: CalendarItem) => out.set(d, [...(out.get(d) ?? []), it])
  for (const it of items) {
    const first = chicagoParts(Date.parse(it.start)).ymd
    if (!it.allDay) { add(first, it); continue }
    const lastExcl = chicagoParts(Date.parse(it.end)).ymd
    for (let d = first; d < lastExcl; d = addDays(d, 1)) add(d, it)
  }
  return out
}

export default async function PrintEvents({ searchParams }: { searchParams: Promise<{ view?: string; month?: string; kind?: string }> }) {
  const sp = await searchParams
  const kind = kindParam(sp.kind)
  const today = chicagoToday()
  const kindLabel = kind ? KIND_LABEL[kind] : 'All events'
  const head = (title: string) => (
    <div className="evprint__head">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="evprint__logo" src="/brand/ccm-logo-horizontal-black.svg" alt="Catholic Community Media" />
      <div>
        <h1>{title}</h1>
        <p>{kindLabel} · catholiccommunityradio.org/events</p>
      </div>
      <PrintNow />
    </div>
  )

  if (sp.view === 'list') {
    const items = await getRange(chicagoWallToUtc(today, 0), chicagoWallToUtc(addDays(today, 60), 0), kind)
    return (
      <main className="evprint evprint--list">
        {head(`Upcoming events from ${longDate.format(chicagoWallToUtc(today, 720))}`)}
        <EventsList items={items} empty="No events in the next 60 days." />
      </main>
    )
  }

  const m = monthBounds(sp.month ?? null, today)
  const items = await getRange(chicagoWallToUtc(m.from, 0), chicagoWallToUtc(m.to, 0), kind)
  const days = byDay(items)
  const gridStart = addDays(m.from, -weekdayOf(m.from))
  const weeks: string[][] = []
  for (let d = gridStart; d < m.to; d = addDays(d, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)))
  return (
    <main className="evprint evprint--month">
      {head(m.label)}
      <table className="evprint__month">
        <thead><tr>{WEEKDAYS.map((w) => <th key={w} scope="col">{w}</th>)}</tr></thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w[0]}>
              {w.map((d) => {
                const list = d.startsWith(m.ym) ? days.get(d) ?? [] : []
                return (
                  <td key={d} className={d.startsWith(m.ym) ? undefined : 'evprint__out'}>
                    <span className="evprint__day">{Number(d.slice(8))}</span>
                    {list.slice(0, PER_CELL).map((it) => (
                      <span key={`${it.id}:${it.occurrenceDate}`} className={`evprint__item evprint__item--${it.kind}`}>
                        {it.allDay ? '' : `${formatChicagoTime(Date.parse(it.start))} `}{it.title}
                      </span>
                    ))}
                    {list.length > PER_CELL ? <span className="evprint__more">+{list.length - PER_CELL} more</span> : null}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
