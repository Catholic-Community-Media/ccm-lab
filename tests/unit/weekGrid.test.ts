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
const pick = ({ day, row, rowSpan, colSpan, title, type }: GridCell) => ({ day, row, rowSpan, colSpan, title, type })

describe('buildWeekGrid', () => {
  it('48 half-hour rows × 7 days (Sun … Sat), every position covered exactly once', () => {
    const g = buildWeekGrid([seg(1, '07:00', '08:00', 'Wake Up!')])
    expect(GRID_DAYS).toEqual(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])
    expect(g.rows).toHaveLength(48)
    expect([g.rows[0].label, g.rows[1].label, g.rows[24].label, g.rows[47].label]).toEqual(['12:00 am', '12:30 am', '12:00 pm', '11:30 pm'])
    const seen = new Map<string, number>()
    for (const c of all(g)) for (let d = c.day; d < c.day + c.colSpan; d++) for (let r = c.row; r < c.row + c.rowSpan; r++) seen.set(`${d}:${r}`, (seen.get(`${d}:${r}`) ?? 0) + 1)
    expect(seen.size).toBe(336)
    expect([...seen.values()].every((n) => n === 1)).toBe(true)
    g.rows.forEach((r, i) => {
      expect(r.cells.every((c) => c.row === i)).toBe(true)
      expect(r.cells.map((c) => c.day)).toEqual([...r.cells.map((c) => c.day)].sort((a, b) => a - b))
    })
    expect(pick(at(g, 3, '03:00'))).toMatchObject({ title: '', type: null })
  })

  it('Mon–Fri block with a Wednesday exception: merged across, then down', () => {
    const wake = [1, 2, 4, 5].map((d) => seg(d, '07:00', '08:00', 'Wake Up!'))
    const g = buildWeekGrid([...wake, seg(3, '07:00', '08:00', 'Wednesday Holy Hour')])
    expect(g.rows[14].cells.filter((c) => c.day >= 1 && c.day <= 5).map(pick)).toEqual([
      { day: 1, row: 14, rowSpan: 2, colSpan: 2, title: 'Wake Up!', type: 'local' },
      { day: 3, row: 14, rowSpan: 2, colSpan: 1, title: 'Wednesday Holy Hour', type: 'local' },
      { day: 4, row: 14, rowSpan: 2, colSpan: 2, title: 'Wake Up!', type: 'local' },
    ])
    expect(g.rows[15].cells.filter((c) => c.day >= 1 && c.day <= 5)).toEqual([])
  })

  it('does not merge across days when the times differ', () => {
    const g = buildWeekGrid([seg(1, '07:00', '08:00', 'Wake Up!'), seg(2, '07:00', '08:30', 'Wake Up!')])
    expect(pick(at(g, 1, '07:00'))).toEqual({ day: 1, row: 14, rowSpan: 2, colSpan: 1, title: 'Wake Up!', type: 'local' })
    expect(pick(at(g, 2, '07:00'))).toEqual({ day: 2, row: 14, rowSpan: 3, colSpan: 1, title: 'Wake Up!', type: 'local' })
  })

  it('quarter-hour starts go in the half-hour they mostly fill; ties go to the earlier half-hour', () => {
    const g = buildWeekGrid([seg(1, '07:00', '07:15', 'Morning Offering'), seg(1, '07:15', '08:00', 'Kresta', 'partner')])
    expect(pick(at(g, 1, '07:00'))).toEqual({ day: 1, row: 14, rowSpan: 1, colSpan: 1, title: 'Morning Offering', type: 'local' })
    expect(pick(at(g, 1, '07:30'))).toEqual({ day: 1, row: 15, rowSpan: 1, colSpan: 1, title: 'Kresta', type: 'partner' })

    const tie = buildWeekGrid([seg(2, '07:15', '07:45', 'Angelus')])
    expect(at(tie, 2, '07:00').title).toBe('Angelus')
    expect(at(tie, 2, '07:30').title).toBe('')

    // 7:30–8:00 is half A, half B: the earlier program keeps it, so there is no false gap.
    const edge = buildWeekGrid([seg(4, '07:00', '07:45', 'A Show'), seg(4, '07:45', '09:00', 'B Show')])
    expect(pick(at(edge, 4, '07:30'))).toMatchObject({ row: 14, rowSpan: 2, title: 'A Show' })
    expect(pick(at(edge, 4, '08:00'))).toMatchObject({ row: 16, rowSpan: 2, title: 'B Show' })
  })

  it('two short programs in one half-hour share the cell, separated by " / "', () => {
    const g = buildWeekGrid([seg(5, '09:00', '09:15', 'News'), seg(5, '09:15', '09:30', 'Prayer'), seg(5, '09:30', '10:00', 'Catholic Answers', 'ewtn')])
    expect(pick(at(g, 5, '09:00'))).toEqual({ day: 5, row: 18, rowSpan: 1, colSpan: 1, title: 'News / Prayer', type: 'local' })
    expect(pick(at(g, 5, '09:30'))).toEqual({ day: 5, row: 19, rowSpan: 1, colSpan: 1, title: 'Catholic Answers', type: 'ewtn' })
  })

  it('a show crossing midnight is clipped at the day boundary and continues in the next day’s column', () => {
    const g = buildWeekGrid([seg(1, '23:00', '01:00', 'Night Watch', 'ewtn')])
    expect(pick(at(g, 1, '23:00'))).toEqual({ day: 1, row: 46, rowSpan: 2, colSpan: 1, title: 'Night Watch', type: 'ewtn' })
    expect(pick(at(g, 2, '00:00'))).toEqual({ day: 2, row: 0, rowSpan: 2, colSpan: 1, title: 'Night Watch', type: 'ewtn' })
    expect(at(g, 2, '01:00').title).toBe('')
  })

  it('all three types; same title and times but a different type is not merged; a daily EWTN show spans the week', () => {
    const g = buildWeekGrid([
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
})
