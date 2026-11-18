import { addDays, chicagoParts, chicagoWallToUtc, wallTimeLabel } from './chicago'
import { normalizeTitle } from './matchShow'
import type { ProgramType, TypedSegment } from './programType'

export const GRID_ROWS = 48
export const GRID_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

/** `day` 0 = Sunday, `row` 0 = 12:00 am. Empty cells have `title: ''` and `type: null`. `live` = a live airing (LIVE tag). */
export type GridCell = { day: number; row: number; rowSpan: number; colSpan: number; title: string; type: ProgramType | null; live: boolean }
/** 48 rows; each lists only the cells that start in it (positions covered by a span are omitted), by day. */
export type GridModel = { rows: { label: string; cells: GridCell[] }[] }

/** Part of a segment inside one Chicago day, in wall-clock minutes (e ≤ 1440). */
type Piece = { day: number; s: number; e: number; title: string; type: ProgramType; live: boolean }

/**
 * DST. Wall-clock minutes are what the grid shows, so the two odd days need care:
 * - Fall back (25-hour day): the 1:00 am hour happens twice. A segment whose wall end is not after its wall start
 *   (1:00 CDT → 1:00 CST) lies in that fold; it is drawn over the 1:00 am rows (wall start → 2:00, then 1:00 → wall end).
 *   Programs from both passes share those cells, joined with " / " — no air is lost and positions stay unique.
 * - Spring forward (23-hour day): wall 2:00–3:00 am does not exist. A piece spanning it is cut around that hour,
 *   so the 2:00 am rows stay empty and no rows shift.
 */
function piecesOf(seg: TypedSegment): Piece[] {
  const out: Piece[] = []
  const add = (day: number, s: number, e: number) => {
    if (e > s) out.push({ day, s, e, title: seg.title, type: seg.type, live: seg.airing === 'live' })
  }
  let t = seg.start
  while (t < seg.end) {
    const p = chicagoParts(t)
    const dayEnd = chicagoWallToUtc(addDays(p.ymd, 1), 0)
    const until = Math.min(seg.end, dayEnd)
    const e = until === dayEnd ? 1440 : chicagoParts(until).minutes
    const elapsed = Math.round((until - t) / 60_000)
    if (e <= p.minutes) {
      add(p.weekday, p.minutes, 120)
      add(p.weekday, 60, e)
    } else if (e - p.minutes > elapsed) {
      add(p.weekday, p.minutes, Math.min(e, 120))
      add(p.weekday, Math.max(p.minutes, 180), e)
    } else {
      add(p.weekday, p.minutes, e)
    }
    t = until
  }
  return out
}

const overlap = (p: Piece, c: number) => Math.max(0, Math.min(p.e, c * 30 + 30) - Math.max(p.s, c * 30))

/** Half-hours a piece mostly fills (rule 2). */
function cellsOf(p: Piece): number[] {
  const first = Math.floor(p.s / 30)
  const last = Math.ceil(p.e / 30) - 1
  const whole: number[] = []
  for (let c = first; c <= last; c++) if (overlap(p, c) === 30) whole.push(c)
  if (whole.length === 0) {
    let best = first
    for (let c = first + 1; c <= last; c++) if (overlap(p, c) > overlap(p, best)) best = c
    return [best]
  }
  const out = [...whole]
  if (first < whole[0] && overlap(p, first) > 15) out.unshift(first)
  if (last > whole[whole.length - 1] && overlap(p, last) > 15) out.push(last)
  return out
}

type Run = { day: number; colSpan: number; key: string; title: string; type: ProgramType | null; live: boolean }

export function buildWeekGrid(segments: TypedSegment[]): GridModel {
  const sorted = segments.flatMap(piecesOf).sort((a, b) => a.day - b.day || a.s - b.s)
  // EWTN often lists a two-hour show as two one-hour entries: join back-to-back airings of one program (same day, same
  // type, same live-ness, same normalised title) so they read as one block and can merge across days. DST fold pieces overlap rather
  // than touch (prev.e !== next.s), so they are left alone. The first title is kept.
  const pieces: Piece[] = []
  for (const p of sorted) {
    const prev = pieces[pieces.length - 1]
    if (prev && prev.day === p.day && prev.e === p.s && prev.type === p.type && prev.live === p.live && normalizeTitle(prev.title) === normalizeTitle(p.title)) {
      pieces[pieces.length - 1] = { ...prev, e: p.e }
    } else pieces.push(p)
  }
  const content: Piece[][][] = Array.from({ length: 7 }, () => Array.from({ length: GRID_ROWS }, () => [] as Piece[]))
  for (const p of pieces) for (const c of cellsOf(p)) content[p.day][c].push(p)
  // A half-hour fully on the air that nobody mostly fills goes to the piece filling most of it (ties: the earlier
  // piece) — no false gaps between back-to-back programs; a real gap (nothing airing part of it) stays empty.
  for (let d = 0; d < 7; d++) {
    for (let c = 0; c < GRID_ROWS; c++) {
      if (content[d][c].length) continue
      let best: Piece | undefined
      let onAir = 0
      for (const p of pieces) {
        if (p.day !== d || overlap(p, c) === 0) continue
        onAir += overlap(p, c)
        if (!best || overlap(p, c) > overlap(best, c)) best = p
      }
      if (best && onAir >= 30) content[d][c].push(best)
    }
  }

  // Titles compare normalised ("The Son Rise Morning Show" = "Son Rise Morning Show", "w/" = "with", "&" = "and"), so EWTN's
  // spelling variants of one program share a block; the cell shows the first variant met.
  const keyOf = (ps: Piece[]) => ps.map((p) => `${normalizeTitle(p.title)}\u0001${p.type}\u0001${p.live}\u0001${p.s}\u0001${p.e}`).join('\u0002')
  // Merge across: consecutive days in a row with the same content.
  const runs: Run[][] = Array.from({ length: GRID_ROWS }, (_, c) => {
    const out: Run[] = []
    for (let d = 0; d < 7; d++) {
      const ps = content[d][c]
      const key = keyOf(ps)
      const prev = out[out.length - 1]
      if (prev && prev.key === key) prev.colSpan++
      else out.push({ day: d, colSpan: 1, key, title: ps.map((p) => p.title).join(' / '), type: ps[0]?.type ?? null, live: ps.some((p) => p.live) })
    }
    return out
  })
  // Merge down: the same run (day, width, content) in the next rows.
  const used = new Set<Run>()
  const rows = runs.map((rowRuns, r) => ({
    label: wallTimeLabel(r * 30),
    cells: rowRuns.filter((run) => !used.has(run)).map((run): GridCell => {
      let rowSpan = 1
      for (;;) {
        const next = runs[r + rowSpan]?.find((n) => n.day === run.day && n.colSpan === run.colSpan && n.key === run.key)
        if (!next) break
        used.add(next)
        rowSpan++
      }
      return { day: run.day, row: r, rowSpan, colSpan: run.colSpan, title: run.title, type: run.type, live: run.live }
    }),
  }))
  return { rows }
}
