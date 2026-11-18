import { describe, expect, it } from 'vitest'
import { chicagoWallToUtc, hhmmToMinutes } from '@/lib/schedule/chicago'
import type { ProgramType, TypedSegment } from '@/lib/schedule/programType'
import { buildWeekGrid, GRID_DAYS, type GridCell, type GridModel } from '@/lib/schedule/weekGrid'

// Sun 2026-11-08 … Sat 2026-11-14 (CST all week). Index = weekday (0 = Sunday).
const YMD = ['2026-11-08', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14']
const seg = (day: number, start: string, end: string, title: string, type: ProgramType = 'local'): TypedSegment => {
  const s = hhmmToMinutes(start)
  let e = hhmmToMinutes(end)
  if (e <= s) e += 1440
  return { start: chicagoWallToUtc(YMD[day], s), end: chicagoWallToUtc(YMD[day], e), title, type, source: type === 'ewtn' ? 'ewtn' : 'local', video: false, pledgeSegment: false }
}
const all = (g: GridModel) => g.rows.flatMap((r) => r.cells)
const at = (g: GridModel, day: number, hhmm: string): GridCell => {
  const r = hhmmToMinutes(hhmm) / 30
  const c = all(g).find((c) => day >= c.day && day < c.day + c.colSpan && r >= c.row && r < c.row + c.rowSpan)
  if (!c) throw new Error(`no cell covers day ${day} ${hhmm}`)
  return c
}
/** Every one of the 48 × 7 = 336 positions is covered by exactly one cell: no gaps, no overlaps, spans inside the grid. */
const coverage = (g: GridModel) => {
  expect(g.rows).toHaveLength(48)
  const seen = new Map<string, number>()
  g.rows.forEach((r, i) => {
    expect(r.cells.every((c) => c.row === i)).toBe(true)
    expect(r.cells.map((c) => c.day)).toEqual([...r.cells.map((c) => c.day)].sort((a, b) => a - b))
    for (const c of r.cells) {
      expect(c.rowSpan >= 1 && c.colSpan >= 1 && c.day + c.colSpan <= 7 && c.row + c.rowSpan <= 48).toBe(true)
      for (let d = c.day; d < c.day + c.colSpan; d++) for (let rr = c.row; rr < c.row + c.rowSpan; rr++) seen.set(`${d}:${rr}`, (seen.get(`${d}:${rr}`) ?? 0) + 1)
    }
  })
  expect(seen.size).toBe(336)
  expect([...seen.values()].every((n) => n === 1)).toBe(true)
}
const build = (segs: TypedSegment[]): GridModel => {
  const g = buildWeekGrid(segs)
  coverage(g)
  return g
}
const pick = ({ day, row, rowSpan, colSpan, title, type }: GridCell) => ({ day, row, rowSpan, colSpan, title, type })

describe('buildWeekGrid', () => {
  it('48 half-hour rows × 7 days (Sun … Sat), every position covered exactly once', () => {
    const g = build([seg(1, '07:00', '08:00', 'Wake Up!')])
    expect(GRID_DAYS).toEqual(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])
    expect(g.rows).toHaveLength(48)
    expect([g.rows[0].label, g.rows[1].label, g.rows[24].label, g.rows[47].label]).toEqual(['12:00 am', '12:30 am', '12:00 pm', '11:30 pm'])
    expect(pick(at(g, 3, '03:00'))).toMatchObject({ title: '', type: null })
  })

  it('Mon–Fri block with a Wednesday exception: merged across, then down', () => {
    const wake = [1, 2, 4, 5].map((d) => seg(d, '07:00', '08:00', 'Wake Up!'))
    const g = build([...wake, seg(3, '07:00', '08:00', 'Wednesday Holy Hour')])
    expect(g.rows[14].cells.filter((c) => c.day >= 1 && c.day <= 5).map(pick)).toEqual([
      { day: 1, row: 14, rowSpan: 2, colSpan: 2, title: 'Wake Up!', type: 'local' },
      { day: 3, row: 14, rowSpan: 2, colSpan: 1, title: 'Wednesday Holy Hour', type: 'local' },
      { day: 4, row: 14, rowSpan: 2, colSpan: 2, title: 'Wake Up!', type: 'local' },
    ])
    expect(g.rows[15].cells.filter((c) => c.day >= 1 && c.day <= 5)).toEqual([])
  })

  it('does not merge across days when the times differ', () => {
    const g = build([seg(1, '07:00', '08:00', 'Wake Up!'), seg(2, '07:00', '08:30', 'Wake Up!')])
    expect(pick(at(g, 1, '07:00'))).toEqual({ day: 1, row: 14, rowSpan: 2, colSpan: 1, title: 'Wake Up!', type: 'local' })
    expect(pick(at(g, 2, '07:00'))).toEqual({ day: 2, row: 14, rowSpan: 3, colSpan: 1, title: 'Wake Up!', type: 'local' })
  })

  it('quarter-hour starts go in the half-hour they mostly fill; ties go to the earlier half-hour', () => {
    const g = build([seg(1, '07:00', '07:15', 'Morning Offering'), seg(1, '07:15', '08:00', 'Kresta', 'partner')])
    expect(pick(at(g, 1, '07:00'))).toEqual({ day: 1, row: 14, rowSpan: 1, colSpan: 1, title: 'Morning Offering', type: 'local' })
    expect(pick(at(g, 1, '07:30'))).toEqual({ day: 1, row: 15, rowSpan: 1, colSpan: 1, title: 'Kresta', type: 'partner' })

    const tie = build([seg(2, '07:15', '07:45', 'Angelus')])
    expect(at(tie, 2, '07:00').title).toBe('Angelus')
    expect(at(tie, 2, '07:30').title).toBe('')

    // 7:30–8:00 is half A, half B: the earlier program keeps it, so there is no false gap.
    const edge = build([seg(4, '07:00', '07:45', 'A Show'), seg(4, '07:45', '09:00', 'B Show')])
    expect(pick(at(edge, 4, '07:30'))).toMatchObject({ row: 14, rowSpan: 2, title: 'A Show' })
    expect(pick(at(edge, 4, '08:00'))).toMatchObject({ row: 16, rowSpan: 2, title: 'B Show' })
  })

  it('two short programs in one half-hour share the cell, separated by " / "', () => {
    const g = build([seg(5, '09:00', '09:15', 'News'), seg(5, '09:15', '09:30', 'Prayer'), seg(5, '09:30', '10:00', 'Catholic Answers', 'ewtn')])
    expect(pick(at(g, 5, '09:00'))).toEqual({ day: 5, row: 18, rowSpan: 1, colSpan: 1, title: 'News / Prayer', type: 'local' })
    expect(pick(at(g, 5, '09:30'))).toEqual({ day: 5, row: 19, rowSpan: 1, colSpan: 1, title: 'Catholic Answers', type: 'ewtn' })
  })

  it('a show crossing midnight is clipped at the day boundary and continues in the next day’s column', () => {
    const g = build([seg(1, '23:00', '01:00', 'Night Watch', 'ewtn')])
    expect(pick(at(g, 1, '23:00'))).toEqual({ day: 1, row: 46, rowSpan: 2, colSpan: 1, title: 'Night Watch', type: 'ewtn' })
    expect(pick(at(g, 2, '00:00'))).toEqual({ day: 2, row: 0, rowSpan: 2, colSpan: 1, title: 'Night Watch', type: 'ewtn' })
    expect(at(g, 2, '01:00').title).toBe('')
  })

  it('all three types; same title and times but a different type is not merged; a daily EWTN show spans the week', () => {
    const g = build([
      seg(1, '12:00', '13:00', 'Open Line', 'local'), seg(2, '12:00', '13:00', 'Open Line', 'partner'), seg(3, '12:00', '13:00', 'Open Line', 'ewtn'),
      ...[0, 1, 2, 3, 4, 5, 6].map((d) => seg(d, '00:00', '01:00', 'Rosary', 'ewtn')),
    ])
    expect([1, 2, 3].map((d) => pick(at(g, d, '12:00')))).toEqual([
      { day: 1, row: 24, rowSpan: 2, colSpan: 1, title: 'Open Line', type: 'local' },
      { day: 2, row: 24, rowSpan: 2, colSpan: 1, title: 'Open Line', type: 'partner' },
      { day: 3, row: 24, rowSpan: 2, colSpan: 1, title: 'Open Line', type: 'ewtn' },
    ])
    expect(pick(at(g, 0, '00:00'))).toEqual({ day: 0, row: 0, rowSpan: 2, colSpan: 7, title: 'Rosary', type: 'ewtn' })
  })

  it('joins back-to-back airings of one program: two one-hour "Catholic Answers Live" Mon–Fri become one 5 x 4 block', () => {
    const segs = [1, 2, 3, 4, 5].flatMap((d) => [seg(d, '17:00', '18:00', 'Catholic Answers Live', 'ewtn'), seg(d, '18:00', '19:00', 'Catholic Answers Live', 'ewtn')])
    const g = build(segs)
    expect(pick(at(g, 1, '17:00'))).toEqual({ day: 1, row: 34, rowSpan: 4, colSpan: 5, title: 'Catholic Answers Live', type: 'ewtn' })
    expect(all(g).filter((c) => c.title === 'Catholic Answers Live')).toHaveLength(1)
  })

  it('a Thu/Fri two-hour split and a Mon–Wed single block merge into one Mon–Fri cell (title variants, first kept)', () => {
    const g = build([
      ...[1, 2, 3].map((d) => seg(d, '06:00', '08:00', 'The Son Rise Morning Show', 'ewtn')),
      ...[4, 5].flatMap((d) => [seg(d, '06:00', '07:00', 'Son Rise Morning Show', 'ewtn'), seg(d, '07:00', '08:00', 'Son Rise Morning Show', 'ewtn')]),
    ])
    expect(pick(at(g, 1, '06:00'))).toEqual({ day: 1, row: 12, rowSpan: 4, colSpan: 5, title: 'The Son Rise Morning Show', type: 'ewtn' })
  })

  it('marks live airings; a live and a non-live airing of the same show are not merged or joined', () => {
    const live = (d: number, start: string, end: string, title: string, type: ProgramType = 'local') => ({ ...seg(d, start, end, title, type), airing: 'live' as const })
    const g = build([
      ...[1, 2, 3].map((d) => live(d, '07:00', '08:00', 'Wake Up!')), seg(4, '07:00', '08:00', 'Wake Up!'),
      live(5, '17:00', '18:00', 'Catholic Answers Live', 'ewtn'), { ...seg(5, '18:00', '19:00', 'Catholic Answers Live', 'ewtn'), airing: 'encore' as const },
    ])
    expect(at(g, 1, '07:00')).toMatchObject({ day: 1, colSpan: 3, title: 'Wake Up!', live: true })
    expect(at(g, 4, '07:00')).toMatchObject({ day: 4, colSpan: 1, title: 'Wake Up!', live: false })
    expect(at(g, 5, '17:00')).toMatchObject({ rowSpan: 2, live: true })
    expect(at(g, 5, '18:00')).toMatchObject({ row: 36, live: false })
    expect(at(g, 3, '03:00').live).toBe(false)
  })

  it('back-to-back different programs or types are not joined', () => {
    const g = build([seg(1, '17:00', '18:00', 'Show A', 'ewtn'), seg(1, '18:00', '19:00', 'Show B', 'ewtn'), seg(2, '17:00', '18:00', 'Show A', 'ewtn'), seg(2, '18:00', '19:00', 'Show A', 'partner')])
    expect(at(g, 1, '18:00').title).toBe('Show B')
    expect(at(g, 2, '18:00').type).toBe('partner')
  })

  it('DST fall back (Sun 2026-11-01, 25 h): the repeated 1:00 am hour is kept and shares the 1:00 rows', () => {
    // Week of Sun Nov 1. 1:00 CDT = 06:00Z, 1:00 CST = 07:00Z, 2:00 CST = 08:00Z.
    const mk = (a: string, b: string, title: string): TypedSegment => ({ start: Date.parse(a), end: Date.parse(b), title, type: 'local', source: 'local', video: false, pledgeSegment: false })
    const g = build([
      mk('2026-11-01T05:00:00Z', '2026-11-01T06:00:00Z', 'Midnight Hour'), // 0:00–1:00 CDT
      mk('2026-11-01T06:00:00Z', '2026-11-01T07:00:00Z', 'First One'), // 1:00 CDT → 1:00 CST: wall start = end
      mk('2026-11-01T07:00:00Z', '2026-11-01T08:00:00Z', 'Second One'), // 1:00–2:00 CST
      mk('2026-11-01T08:00:00Z', '2026-11-01T09:00:00Z', 'Two Am'),
    ])
    expect(at(g, 0, '00:00').title).toBe('Midnight Hour')
    expect(at(g, 0, '01:00').title).toBe('First One / Second One')
    expect(at(g, 0, '01:30').title).toBe('First One / Second One')
    expect(at(g, 0, '02:00').title).toBe('Two Am')
    expect(at(g, 0, '03:00').title).toBe('')
    // Only the first pass: still shown.
    const only = build([mk('2026-11-01T06:00:00Z', '2026-11-01T07:00:00Z', 'First One')])
    expect(pick(at(only, 0, '01:00'))).toEqual({ day: 0, row: 2, rowSpan: 2, colSpan: 1, title: 'First One', type: 'local' })
  })

  it('DST spring forward (Sun 2026-03-08, 23 h): the 2:00 am hour stays empty and no rows shift', () => {
    // 1:00 CST = 07:00Z, 3:00 CDT = 08:00Z, 4:00 CDT = 09:00Z.
    const mk = (a: string, b: string, title: string): TypedSegment => ({ start: Date.parse(a), end: Date.parse(b), title, type: 'local', source: 'local', video: false, pledgeSegment: false })
    const g = build([
      mk('2026-03-08T06:00:00Z', '2026-03-08T08:00:00Z', 'Overnight'), // 0:00 CST → 3:00 CDT, spans the gap
      mk('2026-03-08T08:00:00Z', '2026-03-08T09:00:00Z', 'Three Am'),
      mk('2026-03-08T17:00:00Z', '2026-03-08T18:00:00Z', 'Noon Show'), // 12:00 CDT
    ])
    expect(at(g, 0, '01:30').title).toBe('Overnight')
    expect(at(g, 0, '02:00').title).toBe('')
    expect(at(g, 0, '02:30').title).toBe('')
    expect(at(g, 0, '03:00').title).toBe('Three Am')
    expect(pick(at(g, 0, '12:00'))).toMatchObject({ row: 24, rowSpan: 2, title: 'Noon Show' })
  })

  it('fuzz: ~200 seeded random weeks at 15-minute granularity always cover every position exactly once', () => {
    let x = 20261116
    const rnd = (n: number) => {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0
      return x % n
    }
    const types: ProgramType[] = ['local', 'partner', 'ewtn']
    for (let w = 0; w < 200; w++) {
      const segs: TypedSegment[] = []
      for (let d = 0; d < 7; d++) {
        let m = rnd(4) * 15
        while (m < 1440 && rnd(10) > 0) {
          const len = (1 + rnd(12)) * 15
          const end = Math.min(m + len, 1440)
          const t = types[rnd(3)]
          segs.push({ start: chicagoWallToUtc(YMD[d], m), end: chicagoWallToUtc(YMD[d], end), title: `P${rnd(4)}`, type: t, source: 'local', video: false, pledgeSegment: false })
          m = end + (rnd(3) === 0 ? rnd(3) * 15 : 0)
        }
      }
      coverage(buildWeekGrid(segs))
    }
  })

  it('merges spelling variants of one program into a single block', () => {
    const variants = ['The Son Rise Morning Show', 'Son Rise Morning Show', 'The Son Rise Morning Show', 'Son Rise Morning Show', 'The Son Rise Morning Show']
    const g = build([1, 2, 3, 4, 5].map((d) => seg(d, '05:00', '07:00', variants[d - 1], 'ewtn')))
    const c = at(g, 1, '05:00')
    expect(c).toMatchObject({ day: 1, colSpan: 5, rowSpan: 4, title: 'The Son Rise Morning Show' })
    const w = build([1, 2].map((d) => seg(d, '08:00', '09:00', d === 1 ? 'Take 2 with Jerry & Debbie' : 'Take 2 w/Jerry & Debbie', 'ewtn')))
    expect(at(w, 1, '08:00')).toMatchObject({ colSpan: 2, rowSpan: 2 })
    expect(at(build([seg(1, '08:00', '09:00', 'Rosary', 'ewtn'), seg(2, '08:00', '09:00', 'Chaplet', 'ewtn')]), 1, '08:00').colSpan).toBe(1)
  })
})
