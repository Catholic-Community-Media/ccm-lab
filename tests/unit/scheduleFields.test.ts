import { describe, expect, it } from 'vitest'
import { validateSlotDays, validateEndAfterStart } from '@/lib/schedule/validators'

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
})
