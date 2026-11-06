import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio, parseRootTokens } from '@/styles/contrast'
import { CONTRAST_PAIRS, TOKEN_NAMES } from '@/styles/tokenContract'

const tokens = parseRootTokens(readFileSync('src/styles/tokens.css', 'utf8'))

describe('tokens.css', () => {
  it('defines every contract token', () => {
    for (const n of TOKEN_NAMES) expect(tokens[n], n).toBeTruthy()
  })
  it('meets every contrast pair', () => {
    for (const p of CONTRAST_PAIRS) {
      expect(contrastRatio(tokens[p.fg], tokens[p.bg]), `${p.fg} on ${p.bg}`).toBeGreaterThanOrEqual(p.min)
    }
  })
  it('uses brand colors only where text rules allow', () => {
    const WHITE_TEXT_OK = ['#3954a5', '#d13239']
    const INK_ONLY = ['#6cc7fe', '#ffbd00', '#299cd9', '#74aa21']
    for (const p of CONTRAST_PAIRS) {
      const bg = tokens[p.bg].toLowerCase()
      const fg = tokens[p.fg].toLowerCase()
      if (INK_ONLY.includes(bg)) expect(fg, `${p.fg} on ${p.bg} must be ink`).not.toBe('#ffffff')
      if (fg === '#ffffff' && [...WHITE_TEXT_OK, ...INK_ONLY].includes(bg)) expect(WHITE_TEXT_OK).toContain(bg)
    }
  })
})
