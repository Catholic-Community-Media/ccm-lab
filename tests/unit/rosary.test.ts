import { describe, expect, it } from 'vitest'
import { MYSTERY_DAYS, MYSTERY_LABEL, chicagoWeekday, mysteriesFor } from '@/lib/rosary'

describe('mysteriesFor (Rosarium Virginis Mariae §38, America/Chicago)', () => {
  it.each([
    ['2026-11-08T17:00:00Z', 'glorious'], // Sunday
    ['2026-11-09T17:00:00Z', 'joyful'], // Monday
    ['2026-11-10T17:00:00Z', 'sorrowful'], // Tuesday
    ['2026-11-11T17:00:00Z', 'glorious'], // Wednesday
    ['2026-11-12T17:00:00Z', 'luminous'], // Thursday
    ['2026-11-13T17:00:00Z', 'sorrowful'], // Friday
    ['2026-11-14T17:00:00Z', 'joyful'], // Saturday
  ])('%s → %s', (iso, set) => expect(mysteriesFor(new Date(iso))).toBe(set))

  it('uses Chicago, not UTC: 03:00 UTC Sunday is still Saturday evening in Baton Rouge', () => {
    expect(chicagoWeekday(new Date('2026-11-08T03:00:00Z'))).toBe(6)
    expect(mysteriesFor(new Date('2026-11-08T03:00:00Z'))).toBe('joyful')
  })

  it('has a label and days line for every set', () => {
    for (const s of ['joyful', 'sorrowful', 'glorious', 'luminous'] as const) {
      expect(MYSTERY_LABEL[s]).toMatch(/Mysteries$/)
      expect(MYSTERY_DAYS[s]).toBeTruthy()
    }
  })
})

describe('mysteriesFor robustness', () => {
  it('always returns one of the four sets across a spread of dates', () => {
    const sets = ['joyful', 'sorrowful', 'glorious', 'luminous']
    for (let i = 0; i < 400; i++) expect(sets).toContain(mysteriesFor(new Date(Date.UTC(2026, 0, 1) + i * 86_400_000 + i * 977_000)))
  })
})
