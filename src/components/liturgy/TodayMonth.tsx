'use client'
import { useEffect, useRef, useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin, { type DateClickArg } from '@fullcalendar/interaction'
import type { EventClickArg, EventContentArg, EventInput, EventSourceFuncArg } from '@fullcalendar/core'
import { chicagoToday } from '@/lib/schedule/chicago'
import { seasonVars } from '@/lib/liturgy/colors'
import type { DayInfo } from '@/lib/liturgy/types'
import { DayDetails } from './DayDetails'

/** Liturgical month grid (FullCalendar MIT): one bar per day in its color; click/tap a day for details. Dates are calendar days (UTC grid). */
export function TodayMonth({ month }: { month: string }) {
  const days = useRef(new Map<string, DayInfo>())
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState<DayInfo | null>(null)
  const show = (ymd: string) => { const d = days.current.get(ymd); if (!d) return; setOpen(d) }
  useEffect(() => { if (open && dialog.current && !dialog.current.open) dialog.current.showModal() }, [open])

  const load = async (info: EventSourceFuncArg): Promise<EventInput[]> => {
    const q = new URLSearchParams({ start: info.startStr.slice(0, 10), end: info.endStr.slice(0, 10) })
    const res = await fetch(`/api/liturgy/range?${q}`)
    if (!res.ok) return []
    const { days: list } = (await res.json()) as { days: DayInfo[] }
    for (const d of list) days.current.set(d.date, d)
    return list.map((d) => ({ id: d.date, start: d.date, allDay: true, title: d.name, classNames: ['litcal__ev'], extendedProps: { day: d } }))
  }
  const content = (a: EventContentArg) => {
    const d = a.event.extendedProps.day as DayInfo
    return (
      <span className="litcal__cell" style={seasonVars(d.color)}>
        <span className="litcal__bar" aria-hidden="true" />
        <span className="litcal__name">{d.name}</span>
        {d.local.length ? <span className="litcal__tag">+ local</span> : null}
        {d.reflection ? <span className="litcal__tag litcal__tag--refl">Reflection</span> : null}
      </span>
    )
  }
  return (
    <div className="litcal">
      <FullCalendar
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        initialDate={`${month}-01`}
        timeZone="UTC"
        now={() => chicagoToday()}
        height="auto"
        fixedWeekCount={false}
        headerToolbar={{ left: 'prev,next today', center: 'title', right: '' }}
        buttonIcons={false}
        buttonText={{ prev: '‹ Prev', next: 'Next ›', today: 'Today' }}
        events={load}
        eventContent={content}
        eventClick={(a: EventClickArg) => { a.jsEvent.preventDefault(); show(a.event.startStr.slice(0, 10)) }}
        dateClick={(a: DateClickArg) => show(a.dateStr.slice(0, 10))}
      />
      <dialog ref={dialog} className="litcal__panel" onClose={() => setOpen(null)} aria-label={open?.name ?? 'Day'} style={open ? seasonVars(open.color) : undefined}>
        {open ? <DayDetails day={open} heading="h2" reflectionLabel="Reflection for this day" /> : null}
        <form method="dialog"><button type="submit" className="litcal__close">Close</button></form>
      </dialog>
    </div>
  )
}
