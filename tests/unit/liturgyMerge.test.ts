import { describe, expect, it } from 'vitest'
import { buildDayInfo, parseLitRange } from '@/lib/liturgy/merge'

const day = { date: '2026-11-22', name: 'Our Lord Jesus Christ, King of the Universe', rank: 'SOLEMNITY', rankLabel: 'Solemnity', season: 'ORDINARY_TIME', seasonLabel: 'Ordinary Time', color: 'white' as const, optional: [] }

describe('buildDayInfo', () => {
  it('adds the USCCB link and passes the rest through', () => {
    const d = buildDayInfo(day, { readings: [], local: [], reflection: '/reflections/2026-11-22' })
    expect(d.readingsUrl).toBe('https://bible.usccb.org/bible/readings/112226.cfm')
    expect(d.reflection).toBe('/reflections/2026-11-22')
  })
})

describe('parseLitRange', () => {
  it('accepts YYYY-MM-DD up to 62 days, end exclusive', () => {
    expect(parseLitRange('2026-10-26', '2026-12-07')).toEqual({ start: '2026-10-26', end: '2026-12-07' })
  })
  it('rejects bad, reversed and oversized ranges', () => {
    expect(parseLitRange('2026-13-01', '2026-12-01')).toHaveProperty('error')
    expect(parseLitRange('2026-12-01', '2026-11-01')).toHaveProperty('error')
    expect(parseLitRange('2026-01-01', '2026-06-01')).toHaveProperty('error')
    expect(parseLitRange(null, '2026-06-01')).toHaveProperty('error')
  })
  it('accepts a 62-day span and rejects 63, equal, and out-of-window years', () => {
    expect(parseLitRange('2026-01-01', '2026-03-04')).toEqual({ start: '2026-01-01', end: '2026-03-04' })
    expect(parseLitRange('2026-01-01', '2026-03-05')).toHaveProperty('error')
    expect(parseLitRange('2026-01-01', '2026-01-01')).toHaveProperty('error')
    expect(parseLitRange('1969-12-01', '1969-12-20')).toEqual({ error: 'dates must be between 1970 and 2100' })
    expect(parseLitRange('2101-01-01', '2101-01-20')).toEqual({ error: 'dates must be between 1970 and 2100' })
  })
})
