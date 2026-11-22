import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio, parseBlockTokens, parseDarkTokens, parseRootTokens } from '@/styles/contrast'
import {
  DARK_BACKGROUND_TOKENS, HIGHLIGHTS, HIGHLIGHT_CLASSES, LIGHT_BACKGROUND_TOKENS, TEXT_COLORS, TEXT_COLOR_CLASSES, highlightFromClass, richColorVars, richContrastChecks, richPanelCss, textColorFromClass,
} from '@/styles/richColors'

const css = readFileSync('src/styles/tokens.css', 'utf8')
const root = parseRootTokens(css)
// The light backgrounds come from tokens.css itself, so the contrast test follows token changes.
const dark = parseDarkTokens(css)
const backgrounds = { light: LIGHT_BACKGROUND_TOKENS.map((t) => root[t]), dark: DARK_BACKGROUND_TOKENS.map((t) => dark[t]) }
const rt = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).filter(([k]) => k.startsWith('--rt-')))

describe('brand text colours', () => {
  it('every text colour and highlight reaches 4.5:1 in both themes', () => {
    for (const t of LIGHT_BACKGROUND_TOKENS) expect(root[t], t).toMatch(/^#[0-9a-f]{6}$/i)
    const checks = richContrastChecks(backgrounds)
    expect(checks.length).toBe(40) // per theme: 3 backgrounds × 6 colours + 2 highlights
    for (const c of checks) expect(c.ratio, c.what).toBeGreaterThanOrEqual(4.5)
  })
  it('the check itself catches a failing pair', () => {
    expect(contrastRatio('#74aa21', '#ffffff')).toBeLessThan(4.5) // brand green as text: why the light value is deeper
  })
  it('highlights carry dark ink only (gold and sky never take white text)', () => {
    for (const h of HIGHLIGHTS) for (const t of ['light', 'dark'] as const) expect(h[t].ink.toLowerCase()).not.toBe('#ffffff')
  })
  it('tokens.css holds exactly these values, light on :root and dark in the dark @media block', () => {
    expect(rt(parseBlockTokens(css, ':root'))).toEqual(richColorVars('light'))
    expect(rt(dark)).toEqual(richColorVars('dark'))
    expect(Object.keys(richColorVars('light'))).toHaveLength(TEXT_COLORS.length + 2 * HIGHLIGHTS.length)
  })
  it('maps class names both ways and ignores anything else', () => {
    expect(TEXT_COLOR_CLASSES).toEqual(['tc-navy', 'tc-red', 'tc-green', 'tc-sky', 'tc-gold'])
    expect(HIGHLIGHT_CLASSES).toEqual(['hl-gold', 'hl-sky'])
    expect(textColorFromClass('x tc-navy y')).toBe('navy')
    expect(textColorFromClass('tc-purple')).toBeNull()
    expect(textColorFromClass('hl-gold')).toBeNull()
    expect(textColorFromClass(null)).toBeNull()
    expect(highlightFromClass('hl-sky')).toBe('sky')
    expect(highlightFromClass('tc-sky')).toBeNull()
  })
  it('side-panel CSS shows the light shades and is scoped under .pe', () => {
    const lines = richPanelCss().split('\n')
    for (const l of lines) expect(l.startsWith('.pe ')).toBe(true)
    expect(richPanelCss()).toContain('.pe .tc-navy{color:#1f2f66}')
    expect(richPanelCss()).toContain('.pe .hl-gold{background:#ffe08a;color:#0b1220}')
  })
})

describe('parseBlockTokens', () => {
  it('merges the custom properties of every block with exactly that selector', () => {
    const s = ':root { --a: #111111; }\n/* x { --z: 1; } */\n:root[data-x] { --a: #222222; }\n:root { --b: 2px; }'
    expect(parseBlockTokens(s, ':root')).toEqual({ '--a': '#111111', '--b': '2px' })
    expect(parseBlockTokens(s, ':root[data-x]')).toEqual({ '--a': '#222222' })
  })
})
