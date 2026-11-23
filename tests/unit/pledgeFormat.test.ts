import { describe, expect, it } from 'vitest'
import { countdown, money, percent } from '@/lib/pledge/format'

describe('pledge format', () => {
  it('money and percent', () => {
    expect(money(14250)).toBe('$14,250')
    expect(percent(14250, 25000)).toBe(57)
    expect(percent(30000, 25000)).toBe(100) // the bar caps; the total still shows the real number
    expect(percent(5, 0)).toBe(0)
  })
  it('countdown', () => {
    const now = Date.parse('2027-10-05T14:00:00Z')
    expect(countdown('2027-10-05T14:41:00Z', now)).toBe('41 min left')
    expect(countdown('2027-10-05T15:05:30Z', now)).toBe('1 hr 5 min left')
    expect(countdown('2027-10-05T14:00:20Z', now)).toBe('less than a minute left')
    expect(countdown(null, now)).toBe('happening now')
  })
})
