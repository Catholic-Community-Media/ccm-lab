'use client'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import type { DatesSetArg, EventSourceFuncArg, EventInput } from '@fullcalendar/core'
import type { Kind } from '@/lib/events/types'

type Item = { id: number; occurrenceDate: string; title: string; kind: Kind; start: string; end: string; allDay: boolean; href: string }

/** Month grid (FullCalendar MIT). Visitors see their own time zone here; the list and event pages are Central. */
export function EventsMonth({ month, kind }: { month: string; kind: Kind | null }) {
  const load = async (info: EventSourceFuncArg): Promise<EventInput[]> => {
    const q = new URLSearchParams({ from: info.start.toISOString(), to: info.end.toISOString() })
    if (kind) q.set('kind', kind)
    const res = await fetch(`/api/event-calendar/range?${q}`)
    if (!res.ok) return []
    const { events } = (await res.json()) as { events: Item[] }
    return events.map((e) => ({ id: `${e.id}:${e.occurrenceDate}`, title: e.title, start: e.start, end: e.end, allDay: e.allDay, url: e.href, classNames: [`ev--${e.kind}`] }))
  }
  const datesSet = (a: DatesSetArg) => {
    // The visible range starts in the previous month for most months; the middle is always the shown month.
    const mid = new Date((a.start.getTime() + a.end.getTime()) / 2)
    const ym = `${mid.getFullYear()}-${String(mid.getMonth() + 1).padStart(2, '0')}`
    const u = new URL(window.location.href)
    if (u.searchParams.get('month') === ym) return
    u.searchParams.set('month', ym)
    window.history.replaceState(window.history.state, '', u)
    // Keep the List / Print links on the same month.
    document.querySelectorAll<HTMLAnchorElement>('a[data-keep-month]').forEach((a) => {
      const l = new URL(a.href)
      l.searchParams.set('month', ym)
      a.href = l.toString()
    })
  }
  return (
    <div className="evmonth">
      <FullCalendar
        plugins={[dayGridPlugin]}
        initialView="dayGridMonth"
        initialDate={`${month}-01`}
        timeZone="local"
        height="auto"
        fixedWeekCount={false}
        dayMaxEvents={3}
        headerToolbar={{ left: 'prev,next today', center: 'title', right: '' }}
        // Text buttons: FullCalendar's chevron icons are unlabeled images (axe label-content-name-mismatch).
        buttonIcons={false}
        buttonText={{ prev: '‹ Prev', next: 'Next ›', today: 'Today' }}
        events={load}
        datesSet={datesSet}
        eventTimeFormat={{ hour: 'numeric', minute: '2-digit', meridiem: 'short' }}
      />
    </div>
  )
}
