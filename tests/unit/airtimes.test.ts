import { describe, expect, it } from 'vitest'
import { summarizeAirtimes } from '@/lib/shows/airtimes'
import type { Segment } from '@/lib/schedule/types'

// Mon 2026-11-09 is CST (UTC-6): 13:00 CT = 19:00Z
const seg = (ymd: string, hhUtc: string, mins = 60, p: Partial<Segment> = {}): Segment => {
  const start = Date.parse(`${ymd}T${hhUtc}:00Z`)
  return { start, end: start + mins * 60_000, title: 'Called to Communion', showSlug: 'c2c', source: 'ewtn', video: false, pledgeSegment: false, ...p }
}
const weekdays = ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']

describe('summarizeAirtimes', () => {
  it('collapses Mon–Fri at the same time, lists encores separately', () => {
    const segs = [...weekdays.map((d) => seg(d, '19:00')), seg('2026-11-15', '19:00', 60, { airing: 'encore' })]
    expect(summarizeAirtimes(segs, 'c2c')).toEqual([
      { days: 'Mon–Fri', time: '1:00 PM', encore: false },
      { days: 'Sun', time: '1:00 PM', encore: true },
    ])
  })
  it('two days are a list, seven are Daily, other shows are ignored', () => {
    expect(summarizeAirtimes([seg('2026-11-14', '19:00'), seg('2026-11-15', '19:00')], 'c2c')[0].days).toBe('Sat, Sun')
    const all = ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15'].map((d) => seg(d, '19:00'))
    expect(summarizeAirtimes(all, 'c2c')[0].days).toBe('Daily')
    expect(summarizeAirtimes(all, 'other')).toEqual([])
  })
  it('skips slivers under 15 minutes', () => {
    expect(summarizeAirtimes([seg('2026-11-09', '19:00', 10)], 'c2c')).toEqual([])
  })
  it('Mon, Wed, Fri stays a list (not a range)', () => {
    expect(summarizeAirtimes(['2026-11-09', '2026-11-11', '2026-11-13'].map((d) => seg(d, '19:00')), 'c2c')[0].days).toBe('Mon, Wed, Fri')
  })
})

describe('summarizeAirtimes notBefore', () => {
  it('drops a program that began before the window (11 PM–1 AM would otherwise show 12:00 AM)', () => {
    const from = Date.parse('2026-11-10T06:00:00Z') // Chicago midnight (CST)
    const clipped = seg('2026-11-10', '05:00', 120) // 11 PM the previous night (true start, before the window)
    const faked = seg('2026-11-10', '06:00', 60) // what the old midnight clip produced
    const real = seg('2026-11-11', '05:00', 120) // 11 PM Chicago the same night
    expect(summarizeAirtimes([clipped, real], 'c2c', from).map((l) => l.time)).toEqual(['11:00 PM'])
    expect(summarizeAirtimes([faked], 'c2c').map((l) => l.time)).toEqual(['12:00 AM'])
  })
})
