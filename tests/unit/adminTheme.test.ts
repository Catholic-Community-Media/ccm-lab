import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio, parseBlockTokens } from '@/styles/contrast'

const scss = readFileSync('src/app/(payload)/custom.scss', 'utf8')
// Payload's own backgrounds: page and nav, light (--color-base-0 / -50) and dark (--color-base-900 / -850).
const BG = { light: ['#ffffff', '#f5f5f5'], dark: ['#141414', '#222222'] } as const

describe('admin brand theme (custom.scss)', () => {
  it('the navy accent reads on Payload’s light and dark backgrounds', () => {
    for (const theme of ['light', 'dark'] as const) {
      const accent = parseBlockTokens(scss, `html[data-theme='${theme}']`)['--ccm-accent']
      expect(accent, theme).toMatch(/^#[0-9a-f]{6}$/i)
      for (const bg of BG[theme]) expect(contrastRatio(accent, bg), `${theme} accent on ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('gold primary buttons carry ink text', () => {
    const t = parseBlockTokens(scss, '.btn--style-primary:not(.btn--disabled)')
    expect(t['--bg-color']).toBe('#ffbd00')
    expect(t['--color']).toBe('#0b1220')
    expect(contrastRatio(t['--color'], t['--bg-color'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(t['--hover-color'], t['--hover-bg'])).toBeGreaterThanOrEqual(4.5)
  })
})
