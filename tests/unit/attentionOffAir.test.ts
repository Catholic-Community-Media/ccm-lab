import { describe, expect, it } from 'vitest'
import { buildNeedsAttention } from '@/lib/staff/attention'

const NOW = Date.parse('2026-12-30T15:00:00Z')
const base = { pages: [], oneOffs: [], ewtn: null, today: '2026-12-30', now: NOW }
const daysAgo = (d: number) => new Date(NOW - d * 86_400_000).toISOString()

describe('Needs attention: off-air shows', () => {
  it('lists shows the sync hid in the last 30 days, linking to the show', () => {
    const rows = buildNeedsAttention({ ...base, offAir: { hidden: [{ id: 7, name: 'Advent with EWTN', at: daysAgo(2) }, { id: 8, name: 'Old', at: daysAgo(40) }], back: [], heldBack: 0 } })
    expect(rows.map((r) => r.key)).toEqual(['offair:7'])
    expect(rows[0].title).toContain('Advent with EWTN')
    expect(rows[0].href).toBe('/admin/collections/shows/7')
  })
  it('announces a show that came back in the last week', () => {
    const rows = buildNeedsAttention({ ...base, offAir: { hidden: [], back: [{ id: 7, name: 'Advent with EWTN', at: daysAgo(1) }, { id: 9, name: 'Older', at: daysAgo(9) }], heldBack: 0 } })
    expect(rows.map((r) => r.key)).toEqual(['backonair:7'])
  })
  it('puts a held-back mass hide first, right after a failed import', () => {
    const rows = buildNeedsAttention({ ...base, offAir: { hidden: [], back: [], heldBack: 9 } })
    expect(rows[0].key).toBe('offairheld')
    expect(rows[0].title).toContain('9')
  })
})
