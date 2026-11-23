import { describe, expect, it } from 'vitest'
import { buildStaffNav } from '@/lib/staff/nav'
import { buildNeedsAttention } from '@/lib/staff/attention'

const base = { pages: [], oneOffs: [], ewtn: null, today: '2026-11-18', now: Date.parse('2026-11-18T15:00:00Z') }

describe('Prayer in the staff admin', () => {
  it('editors see prayer in Forms & prayer; volunteers do not', () => {
    const s = buildStaffNav('editor').find((x) => x.label === 'Forms, prayer & pledge')
    expect(s?.links.filter((l) => l.id.startsWith('prayer')).map((l) => [l.label, l.href])).toEqual([['Prayer intentions', '/admin/prayer'], ['Prayer settings', '/admin/globals/prayerSettings']])
    expect(buildStaffNav('volunteer').some((x) => x.label === 'Forms, prayer & pledge')).toBe(false)
  })
  it('Needs attention: to approve, failed emails, no recipients', () => {
    const rows = buildNeedsAttention({ ...base, prayer: { toApprove: 3, failed: 1, noRecipients: true } })
    expect(rows.map((r) => r.title)).toEqual(['Prayer email failed for 1 intention', 'Prayer intentions have no recipients', '3 prayer intentions to approve'])
    expect(rows.every((r) => r.href.startsWith('/admin/'))).toBe(true)
    expect(buildNeedsAttention({ ...base, prayer: { toApprove: 1, failed: 0, noRecipients: false } }).map((r) => r.title)).toEqual(['1 prayer intention to approve'])
  })
})
