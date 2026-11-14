import { describe, expect, it } from 'vitest'
import { isStale, STALE_MESSAGE } from '@/lib/site/staleSave'

describe('isStale', () => {
  it('is stale without a base, or when the base differs from the current version', () => {
    expect(isStale(undefined, '2026-11-14T10:00:00.000Z')).toBe(true)
    expect(isStale('', '2026-11-14T10:00:00.000Z')).toBe(true)
    expect(isStale(123, '2026-11-14T10:00:00.000Z')).toBe(true)
    expect(isStale('2026-11-14T09:00:00.000Z', '2026-11-14T10:00:00.000Z')).toBe(true)
  })
  it('is fresh when the base matches, or when nothing was saved yet and the base says so', () => {
    expect(isStale('2026-11-14T10:00:00.000Z', '2026-11-14T10:00:00.000Z')).toBe(false)
    expect(isStale('new', null)).toBe(false)
  })
  it('has a message that tells staff to reload', () => {
    expect(STALE_MESSAGE).toMatch(/reload/i)
  })
})
