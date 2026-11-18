import { addDays, chicagoParts, formatChicagoTime } from '@/lib/schedule/chicago'

const day = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric' })
const year = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric' })
const monthLabel = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' })
const d = (ms: number) => day.format(ms)
const y = (ms: number) => year.format(ms)

/** Human date/time in Chicago. `end` is exclusive for all-day items. */
export function formatWhen(o: { start: string; end: string; allDay: boolean }): string {
  const s = Date.parse(o.start)
  const e = o.allDay ? Date.parse(o.end) - 3_600_000 * 12 : Date.parse(o.end) // step back into the last all-day date
  const same = chicagoParts(s).ymd === chicagoParts(e).ymd
  if (o.allDay) return same ? `${d(s)}, ${y(s)} · All day` : `${d(s)} – ${d(e)}, ${y(e)}`
  return same ? `${d(s)}, ${y(s)} · ${formatChicagoTime(s)} – ${formatChicagoTime(e)}` : `${d(s)}, ${formatChicagoTime(s)} – ${d(e)}, ${y(e)}, ${formatChicagoTime(e)}`
}

export function monthBounds(ym: string | null, today: string) {
  const v = ym && /^\d{4}-(0[1-9]|1[0-2])$/.test(ym) ? ym : today.slice(0, 7)
  const from = `${v}-01`
  const to = addDays(from, 32).slice(0, 7) + '-01'
  const prev = addDays(from, -1).slice(0, 7)
  return { ym: v, from, to, prev, next: to.slice(0, 7), label: monthLabel.format(Date.parse(`${from}T12:00:00Z`)) }
}

const feed = (site: string, kind: string | null) => `${site.replace(/\/$/, '')}/events.ics${kind ? `?kind=${kind}` : ''}`
export const webcalUrl = (site: string, kind: string | null) => feed(site, kind).replace(/^https?:\/\//, 'webcal://')
export const googleAddUrl = (site: string, kind: string | null) => `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl(site, kind))}`
