import { describe, expect, it } from 'vitest'
import { contrastRatio } from '@/styles/contrast'
import { SEASON_COLORS, seasonVars } from '@/lib/liturgy/colors'

describe('season accents', () => {
  it('every accent/on pair reaches 4.5:1', () => {
    for (const [name, c] of Object.entries(SEASON_COLORS)) expect(contrastRatio(c.accent, c.on), name).toBeGreaterThanOrEqual(4.5)
  })
  it('sets the two custom properties', () => {
    expect(seasonVars('green')).toEqual({ '--season-accent': '#2e7d32', '--on-season-accent': '#ffffff' })
  })
})
