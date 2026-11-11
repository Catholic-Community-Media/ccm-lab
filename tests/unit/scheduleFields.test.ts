import { describe, expect, it } from 'vitest'
import { validateSlotDays, validateEndAfterStart, validateEndDate, withBase, endRule, daysRule } from '@/lib/schedule/validators'

describe('schedule field validators', () => {
  it('needs at least one day', () => {
    expect(validateSlotDays([])).toMatch(/day/)
    expect(validateSlotDays(['1', '2'])).toBe(true)
  })
  it('end must differ from start (end before start = runs past midnight, allowed)', () => {
    expect(validateEndAfterStart('07:00', { start: '07:00' })).toMatch(/differ/)
    expect(validateEndAfterStart('08:00', { start: '07:00' })).toBe(true)
    expect(validateEndAfterStart('01:00', { start: '23:00' })).toBe(true)
  })
  it('one-off last day is optional and must not be before the first day', () => {
    expect(validateEndDate(null, {})).toBe(true)
    expect(validateEndDate('2026-12-24T12:00:00.000Z', { date: '2026-12-24T12:00:00.000Z' })).toBe(true)
    expect(validateEndDate('2027-01-02T12:00:00.000Z', { date: '2026-12-24T12:00:00.000Z' })).toBe(true)
    expect(validateEndDate('2026-12-23T12:00:00.000Z', { date: '2026-12-24T12:00:00.000Z' })).toMatch(/before/)
    expect(validateEndDate('2027-03-01T12:00:00.000Z', { date: '2026-12-24T12:00:00.000Z' })).toMatch(/62/)
  })
})

describe('withBase (keeps Payload’s built-in select validation)', () => {
  const base = (v: unknown) => (v ? (['07:00', '08:00'].includes(v as string) ? true : 'Invalid selection') : 'Required')
  const end = withBase(base, endRule)
  it('empty end -> Required (not silently accepted)', async () => expect(await end('', {})).toBe('Required'))
  it('end not among the options -> invalid selection', async () => expect(await end('99:99', {})).toBe('Invalid selection'))
  it('valid end still gets the extra rule', async () => {
    expect(await end('07:00', { siblingData: { start: '07:00' } })).toMatch(/differ/)
    expect(await end('08:00', { siblingData: { start: '07:00' } })).toBe(true)
  })
  it('days: base option check first, then at-least-one', async () => {
    const dbase = (v: unknown) => (Array.isArray(v) && v.includes('9') ? 'Invalid selection' : true)
    const days = withBase(dbase, daysRule)
    expect(await days(['9'], {})).toBe('Invalid selection')
    expect(await days([], {})).toMatch(/day/)
    expect(await days(['1'], {})).toBe(true)
  })
})
