import { describe, expect, it } from 'vitest'
import { buildSheet, chicagoDateLabel, filterSort } from '@/lib/forms/sheet'
import type { FormDef, StoredSubmission } from '@/lib/forms/types'

const form: FormDef = { id: 7, title: 'General inquiry', fields: [
  { blockType: 'text', name: 'name', label: 'Name' }, { blockType: 'email', name: 'email', label: 'Email' },
  { blockType: 'message', message: {} }, { blockType: 'address', name: 'mail', label: 'Address' }, { blockType: 'textarea', name: 'message', label: 'Message' },
] }
const sub = (id: number, createdAt: string, rows: [string, string][], emailStatus = 'sent'): StoredSubmission =>
  ({ id, createdAt, form: 7, emailStatus: emailStatus as never, emailError: emailStatus === 'failed' ? 'boom' : null, submissionData: rows.map(([field, value]) => ({ field, value })) })
const subs = [
  sub(1, '2026-11-10T15:00:00Z', [['name', 'Zed'], ['email', 'z@e.com'], ['message', 'apple'], ['oldfield', 'legacy']]),
  sub(2, '2026-11-12T15:00:00Z', [['name', 'Amy'], ['mail.street', '1 Main'], ['mail.city', 'BR'], ['mail.state', 'LA'], ['mail.zip', '70801'], ['message', 'banana']], 'failed'),
]

describe('buildSheet', () => {
  const s = buildSheet(form, subs)
  it('one column per input field in form order, then removed fields', () => {
    expect(s.columns).toEqual([
      { key: 'name', label: 'Name', kind: 'value' }, { key: 'email', label: 'Email', kind: 'value' },
      { key: 'mail', label: 'Address', kind: 'address' }, { key: 'message', label: 'Message', kind: 'value' },
      { key: 'oldfield', label: '(removed) oldfield', kind: 'value', removed: true },
    ])
  })
  it('rows newest first; address one cell; reply link and status', () => {
    expect(s.rows.map((r) => r.id)).toEqual([2, 1])
    expect(s.rows[0].cells.mail).toBe('1 Main, BR, LA 70801')
    expect(s.rows[0].raw['mail.zip']).toBe('70801')
    expect(s.rows[0].emailStatus).toBe('failed')
    expect(s.rows[1].replyHref).toMatch(/^mailto:z@e\.com\?subject=Re%3A%20/)
    expect(s.rows[0].replyHref).toBeNull()
  })
})

describe('filterSort', () => {
  const s = buildSheet(form, subs)
  it('searches every cell, case-insensitively', () => {
    expect(filterSort(s, 'BANANA', { key: 'date', dir: 'desc' }).rows.map((r) => r.id)).toEqual([2])
    expect(filterSort(s, '70801', { key: 'date', dir: 'desc' }).rows.map((r) => r.id)).toEqual([2])
  })
  it('sorts by date or by a column', () => {
    expect(filterSort(s, '', { key: 'date', dir: 'asc' }).rows.map((r) => r.id)).toEqual([1, 2])
    expect(filterSort(s, '', { key: 'name', dir: 'asc' }).rows.map((r) => r.cells.name)).toEqual(['Amy', 'Zed'])
  })
})

it('chicagoDateLabel', () => expect(chicagoDateLabel('2026-11-17T16:04:00Z')).toBe('Nov 17, 2026, 10:04 AM'))
