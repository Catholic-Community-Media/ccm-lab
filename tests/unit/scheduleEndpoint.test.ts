import { describe, expect, it } from 'vitest'
import { parseScheduleQuery } from '@/lib/schedule/query'
import { buildWeek } from '@/lib/schedule/week'
import { contrastRatio } from '@/styles/contrast'

const now = Date.parse('2026-11-09T15:00:00Z')
const q = (s: string) => parseScheduleQuery(new URL(`http://x/api/schedule?${s}`), now)

describe('parseScheduleQuery', () => {
  it('defaults to now−2h … now+36h', () => expect(q('market=br')).toEqual({ market: 'br', from: now - 2 * 3600_000, to: now + 36 * 3600_000 }))
  it('rejects a bad market, bad dates, reversed or >15-day ranges', () => {
    expect(q('market=xx')).toHaveProperty('error')
    expect(q('market=br&from=nope')).toHaveProperty('error')
    expect(q('market=br&from=2026-11-10T00:00:00Z&to=2026-11-09T00:00:00Z')).toHaveProperty('error')
    expect(q('market=nola&from=2026-11-10T00:00:00Z&to=2026-11-30T00:00:00Z')).toHaveProperty('error')
  })
  it('rejects ranges outside now−8d … now+22d', () => {
    expect(q('market=br&from=2026-10-01T00:00:00Z&to=2026-10-02T00:00:00Z')).toHaveProperty('error')
    expect(q('market=br&from=2040-01-01T00:00:00Z&to=2040-01-02T00:00:00Z')).toHaveProperty('error')
    expect(q('market=br&from=2026-11-09T00:00:00Z&to=2027-01-01T00:00:00Z')).toHaveProperty('error')
    expect(q('market=br&from=2026-11-02T00:00:00Z&to=2026-11-03T00:00:00Z')).not.toHaveProperty('error')
    expect(q('market=br&from=2026-11-20T00:00:00Z&to=2026-12-01T00:00:00Z')).not.toHaveProperty('error')
  })
})

describe('buildWeek', () => {
  it('7 Chicago days from the start date; a segment crossing midnight appears on both days', () => {
    const seg = { start: '2026-11-10T05:00:00.000Z', end: '2026-11-10T07:00:00.000Z', title: 'Late', source: 'ewtn', video: false, pledgeSegment: false } as const
    const week = buildWeek([seg], '2026-11-09', '2026-11-09')
    expect(week.map((d) => d.ymd)).toEqual(['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15'])
    expect(week[0]).toMatchObject({ label: 'Mon 11/9', isToday: true })
    expect(week[0].segments).toHaveLength(1)
    expect(week[1].segments).toHaveLength(1)
  })
})

describe('schedule colors (WCAG AA)', () => {
  const ink = '#0b1220' // --color-text
  it.each(['#f1f2f5', '#e3f2fb', '#fcebdd', '#ffffff'])('ink on %s >= 4.5', (bg) => expect(contrastRatio(ink, bg)).toBeGreaterThanOrEqual(4.5))
  it('muted host text on the item backgrounds >= 4.5', () => {
    for (const bg of ['#f1f2f5', '#e3f2fb', '#fcebdd']) expect(contrastRatio('#4a5a73', bg)).toBeGreaterThanOrEqual(4.5)
  })
  it('white on the chip colors >= 4.5', () => {
    expect(contrastRatio('#ffffff', '#5b6276')).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio('#ffffff', '#d13239')).toBeGreaterThanOrEqual(4.5)
  })
})
