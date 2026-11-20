import type { CSSProperties } from 'react'
import type { LitColor } from './types'

/** Liturgical colors for Today features only (not the everyday brand palette). White is shown as gold so it reads on white. */
export const SEASON_COLORS: Record<LitColor, { accent: string; on: string; label: string }> = {
  violet: { accent: '#5b2c8f', on: '#ffffff', label: 'Violet' },
  rose: { accent: '#b03a6f', on: '#ffffff', label: 'Rose' },
  white: { accent: '#ffbd00', on: '#0b1220', label: 'White' },
  red: { accent: '#b3261e', on: '#ffffff', label: 'Red' },
  green: { accent: '#2e7d32', on: '#ffffff', label: 'Green' },
}

export const seasonVars = (c: LitColor): CSSProperties => ({ '--season-accent': SEASON_COLORS[c].accent, '--on-season-accent': SEASON_COLORS[c].on }) as CSSProperties
