import { addDays, chicagoParts, chicagoWallToUtc, formatChicagoTime, hhmmToMinutes, weekdayOf } from '@/lib/schedule/chicago'
import type { Drive, Match, PledgeStatus, Seg, Span } from './types'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const todayOf = (now: number) => chicagoParts(now).ymd
const dayStart = (ymd: string) => chicagoWallToUtc(ymd, 0)
const byStart = (a: Span, b: Span) => a.start - b.start

/** An override stamped before today (Chicago) has expired: the 11:59 PM reset, whether or not the cron ran. */
export const isStale = (at: string | null | undefined, now: number): boolean => !at || chicagoParts(Date.parse(at)).ymd < todayOf(now)

function toSpan(ymd: string, s: Seg): Span {
  const end = s.end === '24:00' ? dayStart(addDays(ymd, 1)) : chicagoWallToUtc(ymd, hhmmToMinutes(s.end))
  return { start: chicagoWallToUtc(ymd, hhmmToMinutes(s.start)), end }
}

/** The drive's own live segments on a day: that day's override (may be empty = no live segment), else the default block. */
export function segmentsFor(d: Pick<Drive, 'liveBlock' | 'dayOverrides'>, ymd: string): Span[] {
  const day = d.dayOverrides.find((x) => x.date === ymd)
  return (day ? day.segments : [d.liveBlock]).map((s) => toSpan(ymd, s)).filter((s) => s.end > s.start).sort(byStart)
}

/** Drive segments plus schedule slots flagged pledgeSegment that touch the day. */
export function autoSpans(d: Drive, slots: Span[], ymd: string): Span[] {
  const from = dayStart(ymd), to = dayStart(addDays(ymd, 1))
  return [...segmentsFor(d, ymd), ...slots.filter((s) => s.start < to && s.end > from)].sort(byStart)
}

export function driveOn(d: Drive, now: number): boolean {
  if (d.driveOverride === 'off' && !isStale(d.driveOverrideAt, now)) return false
  const t = todayOf(now)
  return d.startDate <= t && t <= d.endDate
}

export function liveInfo(d: Drive, slots: Span[], now: number): { on: boolean; source: 'auto' | 'manual'; until: number | null } {
  const until = d.liveUntil ? Date.parse(d.liveUntil) : null
  if (d.liveOverride !== 'auto' && !isStale(d.liveOverrideAt, now) && (until == null || now < until)) {
    const on = d.liveOverride === 'live'
    return { on, source: 'manual', until: on ? until : null }
  }
  const seg = autoSpans(d, slots, todayOf(now)).find((s) => s.start <= now && now < s.end)
  return { on: !!seg, source: 'auto', until: seg ? seg.end : null }
}

export function pledgeState(d: Drive | null, slots: Span[], now: number): PledgeStatus {
  if (!d) return { state: 'off', source: 'auto', liveUntil: null }
  if (driveOn(d, now)) {
    const l = liveInfo(d, slots, now)
    return { state: l.on ? 'live' : 'offAir', source: l.source, liveUntil: l.on ? l.until : null }
  }
  const t = todayOf(now)
  // "after having run": past the end date, or ended today with End drive now.
  const ran = d.startDate <= d.endDate && (d.endDate < t || (d.endDate === t && d.startDate <= t))
  const thanks = d.thankYou === 'on' || (d.thankYou === 'auto' && t <= addDays(d.endDate, d.thankYouDays))
  return { state: ran && thanks ? 'ended' : 'off', source: 'auto', liveUntil: null }
}

/** The next segment start after now, today or a later drive day (looks 14 days ahead at most). */
export function nextSegment(d: Drive, slots: Span[], now: number): Span | null {
  let ymd = todayOf(now)
  for (let i = 0; i < 14 && ymd <= d.endDate; i++, ymd = addDays(ymd, 1)) {
    if (ymd < d.startDate) continue
    const s = autoSpans(d, slots, ymd).find((x) => x.start > now)
    if (s) return s
  }
  return null
}

/** "7:00–10:00 AM" when both ends share AM/PM, else "11:00 AM–1:00 PM". */
function range(s: Span): string {
  const a = formatChicagoTime(s.start), b = formatChicagoTime(s.end)
  return a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)}–${b}` : `${a}–${b}`
}
export function nextLabel(s: Span, now: number): string {
  const t = todayOf(now), day = chicagoParts(s.start).ymd
  const when = day === t ? 'today' : day === addDays(t, 1) ? 'tomorrow' : WEEKDAYS[weekdayOf(day)]
  return `Live pledge drive returns ${when} ${range(s)}`
}

export function activeMatch(ms: Match[], now: number): { match: Match; endsAt: number | null } | null {
  const live: { match: Match; endsAt: number | null }[] = []
  for (const m of ms) {
    const until = m.overrideUntil ? Date.parse(m.overrideUntil) : null
    if (m.override !== 'auto' && !isStale(m.overrideAt, now) && (until == null || now < until)) {
      if (m.override === 'on') live.push({ match: m, endsAt: until })
      continue
    }
    const s = Date.parse(m.start), e = Date.parse(m.end)
    if (s <= now && now < e) live.push({ match: m, endsAt: e })
  }
  return live.sort((a, b) => Date.parse(a.match.start) - Date.parse(b.match.start))[0] ?? null
}

/** The drive that is on, else the one showing Thank You, else none. */
export function pickActiveDrive(ds: Drive[], slots: Span[], now: number): Drive | null {
  return ds.find((d) => driveOn(d, now)) ?? ds.find((d) => pledgeState(d, slots, now).state === 'ended') ?? null
}

/** Volunteers may sign in from the day before the drive through its last day. */
export function volunteerDrive(ds: Drive[], now: number): Drive | null {
  const t = todayOf(now)
  return ds.find((d) => driveOn(d, now) || d.startDate === addDays(t, 1)) ?? null
}
