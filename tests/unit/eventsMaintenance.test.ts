import { describe, expect, it, vi } from 'vitest'
import { purgeEventFiles, revertAnnual } from '@/lib/events/maintenance'

describe('revertAnnual', () => {
  it('turns ended, published annual events back into drafts that need a date', async () => {
    const update = vi.fn(async () => ({}))
    const find = vi.fn(async () => ({ docs: [{ id: 4 }, { id: 5 }] }))
    const now = Date.parse('2026-12-10T00:00:00Z')
    expect(await revertAnnual({ find, update } as never, now)).toEqual({ reverted: 2 })
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ collection: 'events', overrideAccess: true,
      where: { and: [{ annual: { equals: true } }, { status: { equals: 'published' } }, { end: { less_than: new Date(now).toISOString() } }] } }))
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ collection: 'events', id: 4, data: { status: 'draft', needsDate: true, featured: false } }))
  })
})

describe('purgeEventFiles', () => {
  it('deletes files whose event ended 90+ days ago, and orphans', async () => {
    const now = Date.parse('2027-04-01T00:00:00Z')
    const files = [{ id: 1, event: { id: 9, end: '2026-12-01T00:00:00Z' } }, { id: 2, event: { id: 10, end: '2027-03-01T00:00:00Z' } }, { id: 3, event: null }]
    const del = vi.fn(async (_a: { id: number }) => ({}))
    const find = vi.fn(async () => ({ docs: files }))
    expect(await purgeEventFiles({ find, delete: del } as never, now)).toEqual({ deleted: 2 })
    expect(del.mock.calls.map((c) => c[0].id)).toEqual([1, 3])
  })
})
