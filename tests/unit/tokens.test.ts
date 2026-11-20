import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio, parseDarkTokens, parseRootTokens } from '@/styles/contrast'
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

const css = readFileSync('src/styles/tokens.css', 'utf8')
const darkOnly = parseDarkTokens(css)
const dark = { ...tokens, ...darkOnly }

describe('tokens.css dark palette', () => {
  it('overrides surface and text tokens', () => {
    for (const n of ['--color-bg', '--color-surface', '--color-surface-2', '--color-text', '--color-text-muted', '--color-border'])
      expect(darkOnly[n], n).toMatch(/^#[0-9a-f]{6}$/i)
  })
  it('meets every contrast pair in dark', () => {
    for (const p of CONTRAST_PAIRS)
      expect(contrastRatio(dark[p.fg], dark[p.bg]), `dark ${p.fg} on ${p.bg}`).toBeGreaterThanOrEqual(p.min)
  })
  it('brand fill stays distinguishable from the dark background (3:1)', () => {
    expect(contrastRatio(dark['--color-brand'], dark['--color-bg'])).toBeGreaterThanOrEqual(3)
  })
})
