import { addDays, chicagoParts, chicagoWallToUtc, hhmmToMinutes, weekdayOf } from './chicago'
import { matchShow } from './matchShow'
import type { EwtnEntry, ScheduleInputs, ScheduleMarket, Segment, SegmentJSON, ShowRef } from './types'

const WEEK_MS = 7 * 86_400_000
const MAX_EXTENSION_WEEKS = 4

/** Shift an instant by n days of Chicago wall clock (so 7 AM stays 7 AM across DST). */
function shiftDays(ms: number, n: number): number {
  const p = chicagoParts(ms)
  return chicagoWallToUtc(addDays(p.ymd, n), p.minutes)
}

export function extendEwtn(entries: EwtnEntry[], untilMs: number): (EwtnEntry & { estimated?: boolean })[] {
  if (entries.length === 0) return entries
  const out: (EwtnEntry & { estimated?: boolean })[] = [...entries]
  let lastEnd = Date.parse(out.at(-1)!.end)
  // Bounded: at most MAX_EXTENSION_WEEKS regardless of untilMs, so no caller can make this unbounded.
  for (let i = 0; i < MAX_EXTENSION_WEEKS && lastEnd < untilMs; i++) {
    const week = out.filter((e) => Date.parse(e.start) >= lastEnd - WEEK_MS)
    const shifted = week.map((e) => ({
      ...e,
      start: new Date(shiftDays(Date.parse(e.start), 7)).toISOString(),
      end: new Date(shiftDays(Date.parse(e.end), 7)).toISOString(),
      estimated: true as const,
    }))
    const fresh = shifted.filter((e) => Date.parse(e.start) >= lastEnd)
    if (fresh.length === 0) break
    out.push(...fresh)
    lastEnd = Date.parse(out.at(-1)!.end)
  }
  return out
}

/** Remove the parts of `base` covered by `top`, then add `top`. */
function overlay(base: Segment[], top: Segment): Segment[] {
  const out: Segment[] = []
  for (const b of base) {
    if (b.end <= top.start || b.start >= top.end) out.push(b)
    else {
      if (b.start < top.start) out.push({ ...b, end: top.start })
      if (b.end > top.end) out.push({ ...b, start: top.end })
    }
  }
  out.push(top)
  return out.sort((a, b) => a.start - b.start)
}

function span(ymd: string, start: string, end: string): [number, number] {
  const s = hhmmToMinutes(start)
  let e = hhmmToMinutes(end)
  if (e <= s) e += 1440
  return [chicagoWallToUtc(ymd, s), chicagoWallToUtc(ymd, e)]
}

function display(title: string, showSlug: string | undefined, shows: ShowRef[]) {
  const show = showSlug ? shows.find((s) => s.slug === showSlug) : matchShow(title, shows)
  return { title: show && !showSlug ? show.name : title, showSlug: show?.visible ? show.slug : undefined }
}

export function resolveSchedule(inputs: ScheduleInputs, market: ScheduleMarket, fromMs: number, toMs: number): Segment[] {
  const { shows } = inputs
  let segs: Segment[] = extendEwtn(inputs.ewtn, toMs)
    .map((e) => ({
      start: Date.parse(e.start), end: Date.parse(e.end), ...display(e.title, undefined, shows),
      host: e.host, airing: e.airing, estimated: e.estimated, source: 'ewtn' as const, video: false, pledgeSegment: false,
    }))
    .filter((s) => s.end > fromMs && s.start < toMs)

  // Days to expand: the day before the range (overnight slots) through the range's last day.
  const firstDay = addDays(chicagoParts(fromMs).ymd, -1)
  const lastDay = chicagoParts(toMs).ymd
  const days: string[] = []
  for (let d = firstDay; d <= lastDay; d = addDays(d, 1)) days.push(d)

  const locals = (specific: boolean) =>
    inputs.slots
      .filter((s) => (specific ? s.market === market : s.market === 'both'))
      .flatMap((s) =>
        days
          .filter((d) => s.days.includes(weekdayOf(d)) && (!s.effectiveFrom || d >= s.effectiveFrom) && (!s.effectiveTo || d <= s.effectiveTo))
          .map((d): Segment => {
            const [start, end] = span(d, s.start, s.end)
            return { start, end, ...display(s.title, s.showSlug, shows), host: s.host, airing: s.live ? 'live' : undefined, source: 'local', video: s.video, pledgeSegment: s.pledgeSegment, refId: s.id }
          }),
      )
  const oneOffs = (specific: boolean) =>
    inputs.overrides
      .filter((o) => (specific ? o.market === market : o.market === 'both') && days.includes(o.date))
      .map((o): Segment => {
        const [start, end] = span(o.date, o.start, o.end)
        return { start, end, ...display(o.title, o.showSlug, shows), host: o.host, airing: o.live ? 'live' : undefined, source: 'override', video: o.video, pledgeSegment: o.pledgeSegment, refId: o.id }
      })

  for (const layer of [locals(false), locals(true), oneOffs(false), oneOffs(true)]) {
    for (const top of layer.sort((a, b) => a.start - b.start)) {
      if (top.end > fromMs && top.start < toMs) segs = overlay(segs, top)
    }
  }
  return segs
    .map((s) => ({ ...s, start: Math.max(s.start, fromMs), end: Math.min(s.end, toMs) }))
    .filter((s) => s.end > s.start)
}

export function onNow(segments: Segment[], nowMs: number): { current?: Segment; next?: Segment } {
  const i = segments.findIndex((s) => s.start <= nowMs && nowMs < s.end)
  const next = segments.find((s) => s.start > nowMs)
  return { ...(i >= 0 ? { current: segments[i] } : {}), ...(next ? { next } : {}) }
}

export const toJSON = (s: Segment): SegmentJSON => ({ ...s, start: new Date(s.start).toISOString(), end: new Date(s.end).toISOString() })
export const fromJSON = (s: SegmentJSON): Segment => ({ ...s, start: Date.parse(s.start), end: Date.parse(s.end) })
