import { addDays, chicagoParts, chicagoWallToUtc, weekdayOf } from '@/lib/schedule/chicago'
import type { DateRow, EventTiming, Occurrence } from './types'

const DAY = 86_400_000
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY)
/** How Payload stores a day-only date (noon UTC keeps the calendar date in every US zone). */
export const dayValue = (ymd: string) => `${ymd}T12:00:00.000Z`
export const dateOf = (v: string | null | undefined) => (v ? v.slice(0, 10) : null)
export const rowDate = (r: DateRow) => dateOf(typeof r === 'string' ? r : r.date)!
const isoAt = (ymd: string, min: number) => new Date(chicagoWallToUtc(ymd, min)).toISOString()

/** First occurrence in Chicago terms. All-day events are midnight-to-midnight (end = midnight of the last day). */
export function localShape(ev: EventTiming) {
  const s = chicagoParts(Date.parse(ev.start))
  const e = chicagoParts(Date.parse(ev.end))
  return { date: s.ymd, startMin: ev.allDay ? 0 : s.minutes, span: Math.max(0, daysBetween(s.ymd, e.ymd)), endMin: ev.allDay ? 0 : e.minutes }
}

const nthOf = (ymd: string) => Math.ceil(Number(ymd.slice(8, 10)) / 7)
const ymOf = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`
/** The date, or null when that day doesn't exist in the month (Feb 31, a 5th Friday…). */
function dateIn(y: number, m: number, day: number): string | null {
  if (day > 31) return null
  const ymd = `${ymOf(y, m)}-${String(day).padStart(2, '0')}`
  return addDays(`${ymOf(y, m)}-01`, day - 1) === ymd ? ymd : null
}
const nthWeekdayIn = (y: number, m: number, weekday: number, n: number) =>
  dateIn(y, m, 1 + ((weekday - weekdayOf(`${ymOf(y, m)}-01`) + 7) % 7) + (n - 1) * 7)

/** Local dates (YYYY-MM-DD) the event starts on, between fromYmd and toYmd inclusive. */
export function occurrenceDates(ev: EventTiming, fromYmd: string, toYmd: string): string[] {
  const { date } = localShape(ev)
  const repeat = ev.repeat ?? 'none'
  if (repeat === 'none') return date >= fromYmd && date <= toYmd ? [date] : []
  const untilRaw = dateOf(ev.repeatUntil) ?? date
  const until = untilRaw < toYmd ? untilRaw : toYmd
  const skip = new Set((ev.skipDates ?? []).map(rowDate))
  const keep = (d: string | null): d is string => !!d && d >= date && d >= fromYmd && d <= until && !skip.has(d)
  const out: string[] = []
  if (repeat === 'weekly') {
    for (let d = date; d <= until; d = addDays(d, 7)) if (keep(d)) out.push(d)
    return out
  }
  let y = Number(date.slice(0, 4))
  let m = Number(date.slice(5, 7))
  const weekday = weekdayOf(date)
  const n = nthOf(date)
  const day = Number(date.slice(8, 10))
  while (`${ymOf(y, m)}-01` <= until) {
    const d = repeat === 'monthlyWeekday' ? nthWeekdayIn(y, m, weekday, n) : dateIn(y, m, day)
    if (keep(d)) out.push(d)
    if (++m > 12) { m = 1; y++ }
  }
  return out
}

/** Occurrences overlapping [from, to) (UTC ms). Same local clock time every time (DST-safe). */
export function expand(ev: EventTiming & { id: number }, from: number, to: number): Occurrence[] {
  const shape = localShape(ev)
  const fromYmd = addDays(chicagoParts(from).ymd, -(shape.span + 1))
  const toYmd = chicagoParts(to).ymd
  return occurrenceDates(ev, fromYmd, toYmd).flatMap((d) => {
    const start = chicagoWallToUtc(d, shape.startMin)
    const end = ev.allDay ? chicagoWallToUtc(addDays(d, shape.span + 1), 0) : chicagoWallToUtc(addDays(d, shape.span), shape.endMin)
    return start < to && end > from ? [{ eventId: ev.id, occurrenceDate: d, start: new Date(start).toISOString(), end: new Date(end).toISOString(), allDay: !!ev.allDay }] : []
  })
}

/** From calendar times (exclusive all-day end) to how events store them. */
export function toStored(i: { start: string; end: string; allDay: boolean }): { start: string; end: string } {
  if (!i.allDay) return { start: i.start, end: i.end }
  const s = chicagoParts(Date.parse(i.start)).ymd
  const lastExclusive = chicagoParts(Date.parse(i.end)).ymd
  const last = addDays(lastExclusive, -1) < s ? s : addDays(lastExclusive, -1)
  return { start: isoAt(s, 0), end: isoAt(last, 0) }
}
