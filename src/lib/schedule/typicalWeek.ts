import { addDays, chicagoParts, chicagoWallToUtc, hhmmToMinutes, wallTimeLabel, weekdayOf } from './chicago'
import { classifySegment, type TypedSegment } from './programType'
import { resolveSchedule } from './resolve'
import type { EwtnEntry, OneOff, ScheduleInputs, ScheduleMarket } from './types'

const DAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** One line of the "Special programming this week" box: "Thanksgiving Mass, Thu 10:00 am". */
export type Special = { id: string; title: string; when: string }

/** Monday of the Mon–Sun week holding `ymd` (Chicago dates). */
export const mondayOf = (ymd: string): string => addDays(ymd, -((weekdayOf(ymd) + 6) % 7))

const weekWindow = (monday: string): [number, number] => [chicagoWallToUtc(monday, 0), chicagoWallToUtc(addDays(monday, 7), 0)]

/**
 * The Monday of the latest Mon–Sun week the EWTN import fully covers (spec §3: never estimated). With no full week,
 * the week with the most imported hours (ties: the later week); with no data at all, this week.
 */
export function pickTypicalWeek(ewtn: EwtnEntry[], todayYmd: string): string {
  if (ewtn.length === 0) return mondayOf(todayYmd)
  const starts = ewtn.map((e) => Date.parse(e.start))
  const ends = ewtn.map((e) => Date.parse(e.end))
  const first = Math.min(...starts)
  const last = Math.max(...ends)
  const covered = (ws: number, we: number) => ewtn.reduce((n, _, i) => n + Math.max(0, Math.min(ends[i], we) - Math.max(starts[i], ws)), 0)
  let best = mondayOf(todayYmd)
  let bestCover = -1
  for (let m = mondayOf(chicagoParts(last).ymd); m >= mondayOf(chicagoParts(first).ymd); m = addDays(m, -7)) {
    const [ws, we] = weekWindow(m)
    const c = covered(ws, we)
    // "Fully imported" means the whole week is on air, not just that the data's first and last entries bracket it.
    if (first <= ws && last >= we && c >= we - ws) return m
    if (c > bestCover) { best = m; bestCover = c }
  }
  return best
}

/** The regular lineup for one Mon–Sun week: weekly slots + imported EWTN, overrides excluded, estimates dropped, typed. */
export function typicalWeekSegments(inputs: ScheduleInputs, market: ScheduleMarket, todayYmd: string): { monday: string; segments: TypedSegment[] } {
  const monday = pickTypicalWeek(inputs.ewtn, todayYmd)
  const [from, to] = weekWindow(monday)
  const segments = resolveSchedule({ ...inputs, overrides: [] }, market, from, to)
    .filter((s) => !s.estimated)
    .map((s): TypedSegment => ({ ...s, type: classifySegment(s, inputs.slots, inputs.shows) }))
  return { monday, segments }
}

/** Overrides for this market with any day inside this Mon–Sun (America/Chicago), soonest first. */
export function specialsThisWeek(overrides: OneOff[], market: ScheduleMarket, todayYmd: string): Special[] {
  const monday = mondayOf(todayYmd)
  const sunday = addDays(monday, 6)
  return overrides
    .filter((o) => o.market === 'both' || o.market === market)
    .map((o) => {
      const end = o.endDate ?? o.date
      return { o, first: o.date > monday ? o.date : monday, last: end < sunday ? end : sunday }
    })
    .filter((x) => x.first <= x.last)
    .sort((a, b) => a.first.localeCompare(b.first) || a.o.start.localeCompare(b.o.start) || a.o.title.localeCompare(b.o.title))
    .map(({ o, first, last }) => {
      const days = first === last ? DAY_ABBR[weekdayOf(first)] : `${DAY_ABBR[weekdayOf(first)]}–${DAY_ABBR[weekdayOf(last)]}`
      // An EWTN override's admin title ("EWTN (local programming off)") is bookkeeping, not something to show readers.
      const title = o.airs === 'ewtn' ? 'EWTN programming in place of local shows' : o.title
      return { id: o.id, title, when: `${days} ${wallTimeLabel(hhmmToMinutes(o.start))}` }
    })
}

/** "Nov 16–22", or "Nov 30 – Dec 6" across a month end. */
export function weekRangeLabel(monday: string): string {
  const [, m1, d1] = monday.split('-').map(Number)
  const [, m2, d2] = addDays(monday, 6).split('-').map(Number)
  return m1 === m2 ? `${MONTH_ABBR[m1 - 1]} ${d1}–${d2}` : `${MONTH_ABBR[m1 - 1]} ${d1} – ${MONTH_ABBR[m2 - 1]} ${d2}`
}

/** "November 16, 2026" for the printout's footer. */
export function longDateLabel(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(Date.UTC(y, m - 1, d)))
}
