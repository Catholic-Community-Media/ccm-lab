'use client'
import { useCallback, useRef, useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { DateSelectArg, DatesSetArg, EventClickArg, EventDropArg, EventInput, EventSourceFuncArg } from '@fullcalendar/core'
import type { EventResizeDoneArg } from '@fullcalendar/interaction'
import type { CalendarItem } from '@/lib/events/queries'
import type { MoveMode } from '@/lib/events/types'
import { QuickCreate, type Selection } from './QuickCreate'
import { RepeatDialog, SeriesMenu } from './RepeatDialog'

type Props = { eventId: number; occurrenceDate: string; repeat: string; updatedAt: string; title: string }
type Change = EventDropArg | EventResizeDoneArg
type Pending =
  | { type: 'move'; info: Change }
  | { type: 'series'; props: Props }
  | { type: 'delete'; props: Props }
  | null

const HOUR = 3_600_000
const editHref = (id: number) => `/admin/collections/events/${id}`

async function post(path: string, body: unknown): Promise<{ ok: boolean; status: number; error?: string }> {
  try {
    const res = await fetch(`/api/event-calendar/${path}`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const out = (await res.json().catch(() => ({}))) as { error?: string }
    return { ok: res.ok, status: res.status, error: out.error }
  } catch { return { ok: false, status: 0 } }
}

/** /admin/events: Google-Calendar-like. Drag to move, drag the bottom edge to resize, drag on empty time to add. */
export function EventsCalendar() {
  const cal = useRef<FullCalendar>(null)
  const [quick, setQuick] = useState<Selection | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [banner, setBanner] = useState<{ text: string; stale: boolean } | null>(null)
  const [wide] = useState(() => typeof window === 'undefined' || window.matchMedia('(min-width: 900px)').matches)
  const [view, setView] = useState(wide ? 'timeGridWeek' : 'dayGridMonth')
  const refetch = () => cal.current?.getApi().refetchEvents()

  const load = useCallback(async (info: EventSourceFuncArg): Promise<EventInput[]> => {
    const q = new URLSearchParams({ from: info.start.toISOString(), to: info.end.toISOString() })
    const res = await fetch(`/api/event-calendar/admin-range?${q}`, { credentials: 'same-origin' })
    if (!res.ok) { setBanner({ text: 'Couldn’t load events. Reload the page.', stale: false }); return [] }
    const { events } = (await res.json()) as { events: CalendarItem[] }
    return events.map((e) => ({
      id: `${e.id}:${e.occurrenceDate}`,
      title: e.status === 'draft' ? `${e.source === 'submission' ? 'Submitted' : 'Draft'} · ${e.title}` : e.title,
      start: e.start, end: e.end, allDay: e.allDay,
      // Contributors can only drag their own drafts.
      ...(e.editable === false ? { startEditable: false, durationEditable: false } : {}),
      classNames: ['ev', `ev--${e.kind}`, ...(e.status === 'draft' ? ['ev--draft'] : [])],
      extendedProps: { eventId: e.id, occurrenceDate: e.occurrenceDate, repeat: e.repeat, updatedAt: e.updatedAt, title: e.title } satisfies Props,
    }))
  }, [])

  async function sendMove(info: Change, mode: MoveMode) {
    const p = info.event.extendedProps as Props
    const start = info.event.start!
    const end = info.event.end ?? new Date(start.getTime() + (info.event.allDay ? 24 * HOUR : HOUR))
    const r = await post('move', { id: p.eventId, base: p.updatedAt, occurrenceDate: p.occurrenceDate, start: start.toISOString(), end: end.toISOString(), allDay: info.event.allDay, mode })
    if (!r.ok) {
      info.revert()
      setBanner(r.status === 409 ? { text: r.error ?? 'Someone else changed this event. Reload to see the latest.', stale: true } : { text: 'Couldn’t save that change. Try again.', stale: false })
      return
    }
    setBanner(null)
    refetch()
  }
  const onChange = (info: Change) => {
    const p = info.event.extendedProps as Props
    if (p.repeat === 'none') void sendMove(info, 'this')
    else setPending({ type: 'move', info })
  }
  async function sendDelete(p: Props, mode: MoveMode) {
    const r = await post('delete', { id: p.eventId, base: p.updatedAt, occurrenceDate: p.occurrenceDate, mode })
    if (!r.ok) setBanner(r.status === 409 ? { text: r.error ?? 'Someone else changed this event. Reload to see the latest.', stale: true } : { text: 'Couldn’t delete it. Try again.', stale: false })
    else setBanner(null)
    refetch()
  }
  const onClick = (a: EventClickArg) => {
    a.jsEvent.preventDefault()
    const p = a.event.extendedProps as Props
    if (p.repeat === 'none') window.location.href = editHref(p.eventId)
    else setPending({ type: 'series', props: p })
  }
  const onSelect = (s: DateSelectArg) => {
    setQuick({ start: s.start.toISOString(), end: s.end.toISOString(), allDay: s.allDay })
    s.view.calendar.unselect()
  }

  return (
    <div className="ea-cal">
      {banner ? (
        <div className="ea-banner" role="alert">
          <span>{banner.text}</span>
          {banner.stale ? <button type="button" className="ea-btn" onClick={() => window.location.reload()}>Reload</button> : <button type="button" className="ea-btn ea-btn--ghost" onClick={() => setBanner(null)}>Dismiss</button>}
        </div>
      ) : null}
      <FullCalendar
        ref={cal}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView={view}
        headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }}
        buttonText={{ today: 'Today', month: 'Month', week: 'Week', day: 'Day' }}
        datesSet={(a: DatesSetArg) => setView(a.view.type)}
        height={view === 'dayGridMonth' ? 'auto' : '80vh'}
        editable
        selectable
        selectMirror
        nowIndicator
        slotDuration="00:15:00"
        snapDuration="00:15:00"
        slotLabelInterval="01:00"
        scrollTime="07:00:00"
        dayMaxEvents={4}
        eventTimeFormat={{ hour: 'numeric', minute: '2-digit', meridiem: 'short' }}
        events={load}
        eventDrop={onChange}
        eventResize={onChange}
        eventClick={onClick}
        select={onSelect}
      />
      {quick ? <QuickCreate selection={quick} onClose={() => setQuick(null)} /> : null}
      {pending?.type === 'move' ? (
        <RepeatDialog
          title="Change a repeating event"
          onChoose={(m) => { const info = pending.info; setPending(null); void sendMove(info, m) }}
          onCancel={() => { pending.info.revert(); setPending(null) }}
        />
      ) : null}
      {pending?.type === 'series' ? (
        <SeriesMenu
          title={pending.props.title}
          onEdit={() => { window.location.href = editHref(pending.props.eventId) }}
          onDelete={() => setPending({ type: 'delete', props: pending.props })}
          onCancel={() => setPending(null)}
        />
      ) : null}
      {pending?.type === 'delete' ? (
        <RepeatDialog
          key="delete"
          title="Delete a repeating event"
          onChoose={(m) => { const p = pending.props; setPending(null); void sendDelete(p, m) }}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </div>
  )
}
