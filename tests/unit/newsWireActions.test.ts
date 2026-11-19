import { describe, expect, it } from 'vitest'
import { wireAction } from '@/endpoints/news'
const NOW = Date.parse('2026-11-18T18:00:00Z')
describe('wireAction', () => {
  it('top defaults to two days; untop clears', () => {
    expect(wireAction('top', NOW)).toEqual({ topStoryUntil: '2026-11-20T18:00:00.000Z' })
    expect(wireAction('top', NOW, '2026-11-25T12:00:00.000Z')).toEqual({ topStoryUntil: '2026-11-25T12:00:00.000Z' })
    expect(wireAction('untop', NOW)).toEqual({ topStoryUntil: null })
  })
  it('a past or bad "until" falls back to two days', () => {
    expect(wireAction('top', NOW, '2026-11-01T00:00:00.000Z')).toEqual({ topStoryUntil: '2026-11-20T18:00:00.000Z' })
    expect(wireAction('top', NOW, 'soon')).toEqual({ topStoryUntil: '2026-11-20T18:00:00.000Z' })
  })
  it('feature / hide toggles', () => {
    expect(wireAction('feature', NOW)).toEqual({ featured: true })
    expect(wireAction('unfeature', NOW)).toEqual({ featured: false })
    expect(wireAction('hide', NOW)).toEqual({ hidden: true })
    expect(wireAction('unhide', NOW)).toEqual({ hidden: false })
  })
  it('rejects unknown actions', () => expect(() => wireAction('nuke' as never, NOW)).toThrow())
})
