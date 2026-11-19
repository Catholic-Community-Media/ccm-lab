import { describe, expect, it } from 'vitest'
import { hostOf, newsTime } from '@/lib/news/format'

const NOW = Date.parse('2026-11-18T18:00:00Z')
describe('newsTime', () => {
  it('minutes, hours, yesterday, then a date', () => {
    expect(newsTime('2026-11-18T17:48:00Z', NOW)).toBe('12 min ago')
    expect(newsTime('2026-11-18T15:00:00Z', NOW)).toBe('3 h ago')
    expect(newsTime('2026-11-17T10:00:00Z', NOW)).toBe('Yesterday')
    expect(newsTime('2026-11-12T15:00:00Z', NOW)).toBe('Nov 12')
    expect(newsTime('2025-12-30T15:00:00Z', NOW)).toBe('Dec 30, 2025')
  })
  it('host for the screen-reader “opens …” note', () => expect(hostOf('https://www.ewtnnews.com/x')).toBe('ewtnnews.com'))
})
