import { describe, expect, it, vi } from 'vitest'
import { KEEP_DEFAULT, KEEP_OPTIONS, keepCutoff, purgeFormResponses } from '@/lib/forms/retention'
import { ALLOWED_TASKS } from '@/lib/cronAuth'

const NOW = new Date('2026-11-17T18:00:00Z')

describe('keepCutoff', () => {
  it('counts calendar months back from now', () => {
    expect(keepCutoff('6m', NOW)?.toISOString()).toBe('2026-05-17T18:00:00.000Z')
    expect(keepCutoff('1y', NOW)?.toISOString()).toBe('2025-11-17T18:00:00.000Z')
    expect(keepCutoff('2y', NOW)?.toISOString()).toBe('2024-11-17T18:00:00.000Z')
  })
  it('Forever never has a cutoff', () => expect(keepCutoff('forever', NOW)).toBeNull())
  it('a missing or unknown value falls back to the 1-year default', () => {
    expect(KEEP_DEFAULT).toBe('1y')
    expect(keepCutoff(null, NOW)?.toISOString()).toBe('2025-11-17T18:00:00.000Z')
    expect(keepCutoff('bogus', NOW)?.toISOString()).toBe('2025-11-17T18:00:00.000Z')
  })
  it('offers 6 months, 1 year, 2 years, Forever', () =>
    expect(KEEP_OPTIONS.map((o) => o.label)).toEqual(['6 months', '1 year', '2 years', 'Forever']))
})

function fakePayload(forms: { id: number; keepResponses?: string | null }[], deletedPerForm = 2) {
  const deletes: { where: unknown }[] = []
  const payload = {
    find: vi.fn(async () => ({ docs: forms })),
    delete: vi.fn(async ({ where }: { where: unknown }) => { deletes.push({ where }); return { docs: Array.from({ length: deletedPerForm }, (_, i) => ({ id: i })), errors: [] } }),
    logger: { info: vi.fn(), error: vi.fn() },
  }
  return { payload: payload as never, raw: payload, deletes }
}

describe('purgeFormResponses', () => {
  it('deletes each form\'s responses older than its cutoff, skipping Forever', async () => {
    const t = fakePayload([{ id: 1, keepResponses: '6m' }, { id: 2, keepResponses: 'forever' }, { id: 3, keepResponses: null }])
    expect(await purgeFormResponses(t.payload, NOW)).toEqual({ deleted: 4 })
    expect(t.deletes).toEqual([
      { where: { and: [{ form: { equals: 1 } }, { createdAt: { less_than: '2026-05-17T18:00:00.000Z' } }] } },
      { where: { and: [{ form: { equals: 3 } }, { createdAt: { less_than: '2025-11-17T18:00:00.000Z' } }] } },
    ])
    expect(t.raw.delete).toHaveBeenCalledWith(expect.objectContaining({ collection: 'form-submissions', overrideAccess: true }))
  })
  it('one form failing does not stop the others', async () => {
    const t = fakePayload([{ id: 1, keepResponses: '1y' }, { id: 2, keepResponses: '1y' }])
    t.raw.delete.mockRejectedValueOnce(new Error('db down'))
    expect(await purgeFormResponses(t.payload, NOW)).toEqual({ deleted: 2 })
    expect(t.raw.logger.error).toHaveBeenCalled()
  })
  it('is an allowed cron task', () => expect(ALLOWED_TASKS).toContain('purgeFormResponses'))
})
