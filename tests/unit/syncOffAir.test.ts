import { describe, expect, it, vi } from 'vitest'
import type { Payload } from 'payload'
import { syncOffAir } from '@/lib/shows/ewtnSync'

const NOW = Date.parse('2026-12-30T08:00:00Z')
const ago = (d: number) => new Date(NOW - d * 86_400_000).toISOString()

function fakePayload(docs: Record<string, unknown>[]) {
  const update = vi.fn(async (a: unknown) => a)
  const updateGlobal = vi.fn(async (a: unknown) => a)
  const payload = { find: vi.fn(async () => ({ docs })), update, updateGlobal, logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } } as unknown as Payload
  return { payload, update, updateGlobal }
}

describe('syncOffAir', () => {
  it('hides, restores and stamps through the sync context, and records the held-back count', async () => {
    const { payload, update, updateGlobal } = fakePayload([
      { id: 1, name: 'Advent with EWTN', visible: true, producedBy: 'ewtn', lastOnEwtnAt: ago(20) },
      { id: 2, name: 'Lent with EWTN', visible: false, producedBy: 'ewtn', offAirSince: ago(250), lastOnEwtnAt: ago(264) },
      { id: 3, name: 'Holy Rosary', visible: true, producedBy: 'ewtn', lastOnEwtnAt: ago(2) },
      { id: 4, name: 'Wake Up!', visible: true, producedBy: 'ccm', airtimes: [{ id: 'x' }] },
    ])
    const r = await syncOffAir(payload, [{ start: '', end: '', title: 'Lent with EWTN' }, { start: '', end: '', title: 'Holy Rosary' }], NOW)
    expect(r).toEqual({ hidden: 1, restored: 1, heldBack: 0 })
    const calls = update.mock.calls.map(([a]) => a as { id: number; data: Record<string, unknown>; context: Record<string, unknown> })
    expect(calls.every((c) => c.context.offAirSync)).toBe(true)
    expect(calls.find((c) => c.id === 1)?.data).toMatchObject({ visible: false })
    expect(calls.find((c) => c.id === 2)?.data).toMatchObject({ visible: true, offAirSince: null })
    expect(calls.find((c) => c.id === 3)?.data).toMatchObject({ lastOnEwtnAt: new Date(NOW).toISOString() })
    expect(calls.find((c) => c.id === 4)).toBeUndefined()
    expect(updateGlobal).toHaveBeenCalledWith(expect.objectContaining({ slug: 'ewtnSchedule', data: { offAirHeldBack: 0 } }))
  })
})
