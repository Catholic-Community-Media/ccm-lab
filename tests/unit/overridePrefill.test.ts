import { describe, expect, it } from 'vitest'
import { overridePrefill } from '@/lib/schedule/overridePrefill'
import type { SegmentJSON } from '@/lib/schedule/types'

const seg = (start: string, end: string, title = 'Daily Mass'): SegmentJSON => ({ start, end, title, source: 'ewtn', video: false, pledgeSegment: false })
const params = (s: SegmentJSON, m: 'br' | 'nola' = 'br') => new URLSearchParams(overridePrefill(s, m))

describe('overridePrefill', () => {
  it('uses Chicago wall clock (CST, UTC-6)', () => {
    const p = params(seg('2026-11-09T14:00:00.000Z', '2026-11-09T15:30:00.000Z'), 'nola')
    expect(Object.fromEntries(p)).toEqual({ prefill: '1', date: '2026-11-09', start: '08:00', end: '09:30', market: 'nola', title: 'Daily Mass' })
  })
  it('turns an end at Chicago midnight into 24:00', () => {
    const p = params(seg('2026-11-10T04:00:00.000Z', '2026-11-10T06:00:00.000Z'))
    expect(p.get('date')).toBe('2026-11-09')
    expect(p.get('start')).toBe('22:00')
    expect(p.get('end')).toBe('24:00')
  })
  it('handles the 2026-11-01 fall-back day (CDT before 07:00Z, CST after)', () => {
    const p = params(seg('2026-11-01T05:30:00.000Z', '2026-11-01T07:00:00.000Z'))
    expect(p.get('date')).toBe('2026-11-01')
    expect(p.get('start')).toBe('00:30')
    expect(p.get('end')).toBe('01:00')
  })
  it('handles the 2026-03-08 spring-forward day (CST before 08:00Z, CDT after)', () => {
    const p = params(seg('2026-03-08T07:30:00.000Z', '2026-03-08T08:30:00.000Z'))
    expect(p.get('date')).toBe('2026-03-08')
    expect(p.get('start')).toBe('01:30')
    expect(p.get('end')).toBe('03:30')
    const q = params(seg('2026-03-09T04:00:00.000Z', '2026-03-09T05:00:00.000Z'))
    expect(q.get('start')).toBe('23:00')
    expect(q.get('end')).toBe('24:00')
  })
  it('rounds start down and end up to the 15-minute grid', () => {
    const p = params(seg('2026-11-09T14:07:00.000Z', '2026-11-09T15:01:00.000Z'))
    expect(p.get('start')).toBe('08:00')
    expect(p.get('end')).toBe('09:15')
  })
  it('encodes the title', () => {
    expect(overridePrefill(seg('2026-11-09T14:00:00Z', '2026-11-09T15:00:00Z', 'Take 2 w/Jerry & Debbie'), 'br')).toContain('title=Take+2+w%2FJerry+%26+Debbie')
  })
})
