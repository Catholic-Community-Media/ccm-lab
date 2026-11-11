import { describe, expect, it } from 'vitest'
import { displayTitle, liveSubline, liveTitle, mediaText } from '@/player/display'
import type { Source } from '@/player/state'

const live: Source = { kind: 'live', marketKey: 'br', url: 'u', title: 'Live radio', backupPlayerUrl: 'p' }
const ep: Source = { kind: 'episode', id: 'e', url: 'u', title: 'Wake Up! 11/5', showName: 'Wake Up!' }
// 2026-11-10 13:00 Chicago (CST) = 19:00Z
const current = { title: 'Wake Up!', end: Date.parse('2026-11-10T14:00:00Z') }

describe('player live display', () => {
  it('title is the current program, falling back to Live radio', () => {
    expect(liveTitle(current)).toBe('Wake Up!')
    expect(liveTitle(undefined)).toBe('Live radio')
    expect(displayTitle(live, current)).toBe('Wake Up!')
    expect(displayTitle(null, null)).toBe('Live radio')
  })
  it('episodes keep their own title', () => {
    expect(displayTitle(ep, current)).toBe('Wake Up! 11/5')
  })
  it('second line is "Live · until <time>" or omitted', () => {
    expect(liveSubline(current)).toBe('Live · until 8:00 AM')
    expect(liveSubline(undefined)).toBeNull()
  })
  it('media session: program title with market in the artist line', () => {
    expect(mediaText(live, current, 'Baton Rouge')).toEqual({ title: 'Wake Up!', artist: 'Catholic Community Radio · Baton Rouge' })
    expect(mediaText(live, null, 'Baton Rouge').title).toBe('Live radio')
    expect(mediaText(ep, current, 'Baton Rouge')).toEqual({ title: 'Wake Up! 11/5', artist: 'Wake Up!' })
  })
})
