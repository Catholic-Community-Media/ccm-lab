import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))
vi.mock('@payload-config', () => ({ default: {} }))
import { parseRange } from '@/lib/events/queries'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'

describe('parseRange', () => {
  it('accepts dates (Chicago midnight) and ISO instants', () => {
    expect(parseRange({ from: '2026-12-01', to: '2027-01-01', kind: 'ccm' })).toEqual({ from: chicagoWallToUtc('2026-12-01', 0), to: chicagoWallToUtc('2027-01-01', 0), kind: 'ccm' })
    expect(parseRange({ from: '2026-12-01T06:00:00Z', to: '2026-12-08T06:00:00Z' })).toMatchObject({ kind: null })
  })
  it('rejects bad, reversed or too-long ranges and unknown kinds become null', () => {
    expect(parseRange({ from: 'x', to: '2026-12-01' })).toEqual({ error: 'Give from and to dates.' })
    expect(parseRange({ from: '2026-12-08', to: '2026-12-01' })).toEqual({ error: 'from must be before to.' })
    expect(parseRange({ from: '2026-01-01', to: '2026-03-15' })).toEqual({ error: 'Ask for 62 days or fewer.' })
    expect(parseRange({ from: '2026-12-01', to: '2026-12-02', kind: 'bogus' })).toMatchObject({ kind: null })
  })
})
