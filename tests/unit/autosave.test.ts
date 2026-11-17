import { describe, expect, it } from 'vitest'
import { savedAgo, shouldAutosave } from '@/lib/blocks/autosave'

const base = { dirty: true, busy: false, stale: false, lastChange: 0, now: 31_000 }
describe('shouldAutosave', () => {
  it('saves a draft 30 s after the last change', () => {
    expect(shouldAutosave(base)).toBe(true)
    expect(shouldAutosave({ ...base, now: 29_000 })).toBe(false)
  })
  it('never while clean, saving, or stale', () => {
    expect(shouldAutosave({ ...base, dirty: false })).toBe(false)
    expect(shouldAutosave({ ...base, busy: true })).toBe(false)
    expect(shouldAutosave({ ...base, stale: true })).toBe(false)
  })
  it('honours a shorter quiet time', () => {
    expect(shouldAutosave({ ...base, now: 1_500, quietMs: 1_000 })).toBe(true)
  })
})
describe('savedAgo', () => {
  it('reads naturally', () => {
    expect(savedAgo(2_000)).toBe('just now')
    expect(savedAgo(10_000)).toBe('10 s ago')
    expect(savedAgo(185_000)).toBe('3 min ago')
  })
})
