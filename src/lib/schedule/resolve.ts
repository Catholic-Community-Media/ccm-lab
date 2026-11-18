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

/** Remove the parts of `base` inside [start, end). */
function cut(base: Segment[], start: number, end: number): Segment[] {
  const out: Segment[] = []
  for (const b of base) {
    if (b.end <= start || b.start >= end) out.push(b)
    else {
      if (b.start < start) out.push({ ...b, end: start })
      if (b.end > end) out.push({ ...b, start: end })
    }
  }
  return out
}

/** Remove the parts of `base` covered by the `tops`' combined window, then add them. */
function overlay(base: Segment[], tops: Segment[], start: number, end: number): Segment[] {
  return [...cut(base, start, end), ...tops].sort((a, b) => a.start - b.start)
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
            const shown = display(s.title, s.showSlug, shows)
            return { start, end, ...shown, title: s.encore ? `${shown.title} (Encore)` : shown.title, host: s.host, airing: s.live ? 'live' : s.encore ? 'encore' : undefined, source: 'local', video: s.video, pledgeSegment: s.pledgeSegment, refId: s.id }
          }),
      )
  // Each layer item is a window plus what fills it: one program, or EWTN's own pieces (none if EWTN has no data).
  type Fill = { start: number; end: number; tops: Segment[] }
  const one = (s: Segment): Fill => ({ start: s.start, end: s.end, tops: [s] })
  const ewtnBase = segs
  const oneOffs = (airs: 'program' | 'ewtn', specific: boolean): Fill[] =>
    inputs.overrides
      .filter((o) => o.airs === airs && (specific ? o.market === market : o.market === 'both'))
      .flatMap((o) =>
        days
          .filter((d) => d >= o.date && d <= (o.endDate ?? o.date))
          .map((d): Fill => {
            const [start, end] = span(d, o.start, o.end)
            if (airs === 'program') {
              return one({ start, end, ...display(o.title, o.showSlug, shows), host: o.host, airing: o.live ? 'live' : undefined, source: 'override', video: o.video, pledgeSegment: o.pledgeSegment, refId: o.id })
            }
            const tops = ewtnBase
              .filter((e) => e.end > start && e.start < end)
              .map((e) => ({ ...e, start: Math.max(e.start, start), end: Math.min(e.end, end), refId: o.id }))
            return { start, end, tops }
          }),
      )

  // Precedence, lowest first: weekly slots, EWTN one-offs, program one-offs (each: both markets, then market-specific).
  const layers = [locals(false).map(one), locals(true).map(one), oneOffs('ewtn', false), oneOffs('ewtn', true), oneOffs('program', false), oneOffs('program', true)]
  for (const layer of layers) {
    for (const f of layer.sort((a, b) => a.start - b.start)) {
      if (f.end > fromMs && f.start < toMs) segs = overlay(segs, f.tops, f.start, f.end)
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
