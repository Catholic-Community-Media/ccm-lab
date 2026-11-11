import { chicagoParts } from './chicago'
import type { ScheduleMarket, SegmentJSON } from './types'

const pad = (n: number) => String(n).padStart(2, '0')
const hhmm = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`

/** Query string for the one-off create form, pre-filled from an EWTN segment (Chicago wall clock, 15-min grid). */
export function overridePrefill(s: SegmentJSON, market: ScheduleMarket): string {
  const a = chicagoParts(Date.parse(s.start))
  const b = chicagoParts(Date.parse(s.end))
  const start = Math.floor(a.minutes / 15) * 15
  // An end on a later Chicago day (midnight) is "24:00"; the form has no value past it.
  const end = b.ymd !== a.ymd ? 24 * 60 : Math.ceil(b.minutes / 15) * 15
  return new URLSearchParams({ prefill: '1', date: a.ymd, start: hhmm(start), end: end >= 24 * 60 ? '24:00' : hhmm(end), market, title: s.title }).toString()
}
