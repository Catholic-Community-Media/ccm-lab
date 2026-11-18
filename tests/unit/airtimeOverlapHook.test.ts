import { describe, expect, it, vi } from 'vitest'
import { airtimeOverlapHook } from '@/lib/schedule/airtimeOverlapHook'
import { kindFor, networkFor } from '@/lib/shows/producedBy'

const at = (start: string, end: string) => ({ days: ['1'], start, end, market: 'all', live: false, video: false, pledgeSegment: false, encore: false })
const other = { id: 2, name: 'Other Show', slug: 'other', airtimes: [at('09:00', '10:00')] }
const run = (args: Record<string, unknown>) => {
  const find = vi.fn(async () => ({ docs: [other] }))
  const p = airtimeOverlapHook({ req: { payload: { find } }, context: {}, ...args } as never)
  return { find, p }
}

describe('airtimeOverlapHook', () => {
  it('does not check or query on partial saves without airtimes, even if the stored airtimes overlap', async () => {
    const { find, p } = run({ data: { lastFetchedAt: 'x' }, originalDoc: { id: 1, name: 'Mine', airtimes: [at('09:30', '10:30')] } })
    await expect(p).resolves.toEqual({ lastFetchedAt: 'x' })
    expect(find).not.toHaveBeenCalled()
  })
  it('throws naming the other show when saved airtimes overlap', async () => {
    const { p } = run({ data: { name: 'Mine', airtimes: [at('09:30', '10:30')] }, originalDoc: { id: 1, name: 'Mine' } })
    const err = await p.catch((e: { name: string; data?: unknown }) => e)
    expect((err as { name: string }).name).toBe('ValidationError')
    expect(JSON.stringify((err as { data?: unknown }).data)).toContain('Overlaps Other Show')
  })
  it('passes non-overlapping airtimes', async () => {
    const { p } = run({ data: { airtimes: [at('11:00', '12:00')] }, originalDoc: { id: 1, name: 'Mine' } })
    await expect(p).resolves.toBeTruthy()
  })
  it('skips with context.skipAirtimeOverlap', async () => {
    const find = vi.fn()
    const data = { airtimes: [at('09:30', '10:30')] }
    await expect(airtimeOverlapHook({ data, originalDoc: { id: 1 }, req: { payload: { find } }, context: { skipAirtimeOverlap: true } } as never)).resolves.toBe(data)
    expect(find).not.toHaveBeenCalled()
  })
})

describe('kindFor / networkFor', () => {
  it('kind follows producedBy, and is kept when producedBy is not in the save', () => {
    expect(kindFor('ccm', 'national')).toBe('local')
    expect(kindFor('ewtn', 'local')).toBe('national')
    expect(kindFor('other', 'local')).toBe('national')
    expect(kindFor(undefined, 'national')).toBe('national')
    expect(kindFor(undefined, undefined)).toBe('local')
  })
  it('network is cleared when producedBy is in the save and is not other', () => {
    expect(networkFor('ccm', 5)).toBeNull()
    expect(networkFor('ewtn', 5)).toBeNull()
    expect(networkFor('other', 5)).toBe(5)
    expect(networkFor(undefined, 5)).toBe(5)
  })
})
