import { addDays, chicagoParts, chicagoWallToUtc } from '@/lib/schedule/chicago'
import { dateOf, dayValue, daysBetween, localShape, rowDate, toStored } from './recur'
import type { EventDoc, EventOps, MoveMode } from './types'

const COPY_KEYS = ['title', 'kind', 'status', 'allDay', 'location', 'address', 'city', 'state', 'zip', 'summary', 'description', 'image', 'registrationUrl', 'register', 'zeffyUrl', 'rsvpForm', 'moreInfoPage', 'featured', 'featureUntil', 'source'] as const
const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? (v as { id: number }).id : v)

/** Content a split-off event keeps. Never the slug (a new one is made), the submitter, the submitted file or annual flags. */
export function copyFields(ev: EventDoc): Partial<EventDoc> {
  const out: Record<string, unknown> = {}
  for (const k of COPY_KEYS) if (ev[k] !== undefined) out[k] = ['image', 'rsvpForm', 'moreInfoPage'].includes(k) ? idOf(ev[k]) : ev[k]
  return out as Partial<EventDoc>
}

const skipList = (ev: EventDoc) => (ev.skipDates ?? []).map((s) => ({ date: dayValue(rowDate(s)) }))
const shiftDay = (v: string | null | undefined, n: number) => (v ? dayValue(addDays(dateOf(v)!, n)) : null)
const isSeries = (ev: EventDoc) => (ev.repeat ?? 'none') !== 'none'

export function planMove(i: { event: EventDoc; occurrenceDate: string; start: string; end: string; allDay: boolean; mode: MoveMode }): EventOps {
  const ev = i.event
  const moved = { ...toStored(i), allDay: i.allDay }
  if (!isSeries(ev)) return { update: { id: ev.id, data: moved } }
  const first = localShape(ev).date
  const mode: MoveMode = i.mode === 'following' && i.occurrenceDate === first ? 'all' : i.mode
  const newDate = chicagoParts(Date.parse(moved.start)).ymd
  const shift = daysBetween(i.occurrenceDate, newDate)
  if (mode === 'this') {
    return {
      update: { id: ev.id, data: { skipDates: [...skipList(ev), { date: dayValue(i.occurrenceDate) }] } },
      create: { ...copyFields(ev), ...moved, repeat: 'none', repeatUntil: null, skipDates: [], detachedFrom: ev.id },
    }
  }
  if (mode === 'following') {
    const before = skipList(ev).filter((s) => dateOf(s.date)! < i.occurrenceDate)
    const after = skipList(ev).filter((s) => dateOf(s.date)! >= i.occurrenceDate).map((s) => ({ date: shiftDay(s.date, shift)! }))
    return {
      update: { id: ev.id, data: { repeatUntil: dayValue(addDays(i.occurrenceDate, -1)), skipDates: before } },
      create: { ...copyFields(ev), ...moved, repeat: ev.repeat, repeatUntil: shiftDay(ev.repeatUntil, shift), skipDates: after, detachedFrom: ev.id },
    }
  }
  // All events: same day shift for the whole series, the moved occurrence's local times.
  const m = localShape({ ...moved })
  const seriesDate = addDays(first, shift)
  const start = new Date(chicagoWallToUtc(seriesDate, m.startMin)).toISOString()
  const end = new Date(chicagoWallToUtc(addDays(seriesDate, m.span), m.endMin)).toISOString()
  return { update: { id: ev.id, data: { start, end, allDay: i.allDay, repeatUntil: shiftDay(ev.repeatUntil, shift), skipDates: skipList(ev).map((s) => ({ date: shiftDay(s.date, shift)! })) } } }
}

export function planDelete(i: { event: EventDoc; occurrenceDate: string; mode: MoveMode }): EventOps {
  const ev = i.event
  if (!isSeries(ev) || i.mode === 'all') return { delete: ev.id }
  if (i.mode === 'this') return { update: { id: ev.id, data: { skipDates: [...skipList(ev), { date: dayValue(i.occurrenceDate) }] } } }
  if (i.occurrenceDate === localShape(ev).date) return { delete: ev.id }
  return { update: { id: ev.id, data: { repeatUntil: dayValue(addDays(i.occurrenceDate, -1)), skipDates: skipList(ev).filter((s) => dateOf(s.date)! < i.occurrenceDate) } } }
}
