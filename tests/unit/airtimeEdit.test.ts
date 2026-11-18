import { describe, expect, it } from 'vitest'
import { applyAirtimeEdit, planAirtimeEdit } from '@/lib/schedule/airtimeEdit'

const row = { days: ['1'], start: '13:00', end: '14:00', market: 'both' as const, live: false, video: false, pledgeSegment: false, encore: false }

describe('planAirtimeEdit', () => {
  it('add to an existing show needs showId + base', () => {
    expect(planAirtimeEdit({ op: 'add', showId: 3, base: '2026-11-17T00:00:00.000Z', airtime: row })).toMatchObject({ ok: true, req: { op: 'add', showId: 3 } })
    expect(planAirtimeEdit({ op: 'add', showId: 3, airtime: row })).toMatchObject({ ok: false })
  })
  it('add with a new show needs a name and Produced by; Another provider needs a network', () => {
    expect(planAirtimeEdit({ op: 'add', newShow: { name: 'Christ is the Answer', producedBy: 'other', network: 4 }, airtime: row })).toMatchObject({ ok: true })
    expect(planAirtimeEdit({ op: 'add', newShow: { name: ' ', producedBy: 'ccm' }, airtime: row })).toEqual({ ok: false, error: 'Give the new show a name.' })
    expect(planAirtimeEdit({ op: 'add', newShow: { name: 'X', producedBy: 'nope' }, airtime: row })).toEqual({ ok: false, error: 'Pick who produces the show.' })
    expect(planAirtimeEdit({ op: 'add', newShow: { name: 'X', producedBy: 'other' }, airtime: row })).toEqual({ ok: false, error: 'Pick the provider.' })
  })
  it('update/delete need a rowId; bad airtimes are refused with the parse message', () => {
    expect(planAirtimeEdit({ op: 'delete', showId: 3, base: 'b' })).toEqual({ ok: false, error: 'Missing airtime.' })
    expect(planAirtimeEdit({ op: 'update', showId: 3, base: 'b', rowId: 'r', airtime: { ...row, days: [] } })).toEqual({ ok: false, error: 'Pick at least one day.' })
  })
})

describe('applyAirtimeEdit', () => {
  const rows = [{ ...row, id: 'a' }, { ...row, id: 'b', days: ['2'] }]
  it('adds, updates in place (keeping the id) and deletes', () => {
    expect(applyAirtimeEdit(rows, { op: 'add', showId: 1, base: 'x', airtime: { ...row, days: ['5'] } })).toHaveLength(3)
    expect(applyAirtimeEdit(rows, { op: 'update', showId: 1, base: 'x', rowId: 'b', airtime: { ...row, days: ['6'] } })![1]).toEqual({ ...row, id: 'b', days: ['6'] })
    expect(applyAirtimeEdit(rows, { op: 'delete', showId: 1, base: 'x', rowId: 'a' })).toEqual([{ ...row, id: 'b', days: ['2'] }])
    expect(applyAirtimeEdit(rows, { op: 'delete', showId: 1, base: 'x', rowId: 'zz' })).toBeNull()
  })
})
