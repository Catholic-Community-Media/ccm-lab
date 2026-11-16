import { contrastRatio } from './contrast'

// Brand colours for rich text. Content stores class names only (tc-*, hl-*), so a future site dark mode
// (html[data-site-theme="dark"]) needs no content change. Light values: deeper shades of the brand red/green/sky/gold so
// text passes on the light page; dark values: bright brand sky/gold and lighter navy/red/green tints.
// tokens.css must hold exactly richColorVars('light') on :root and richColorVars('dark') on :root[data-site-theme='dark'].
export type Theme = 'light' | 'dark'
export type TextColorName = 'navy' | 'red' | 'green' | 'sky' | 'gold'
export type HighlightName = 'gold' | 'sky'

export const TEXT_COLORS: readonly { name: 'default' | TextColorName; label: string; hint?: string; light: string; dark: string }[] = [
  { name: 'default', label: 'Default', light: '#0b1220', dark: '#e8eef8' },
  { name: 'navy', label: 'Navy', light: '#1f2f66', dark: '#a9b8ec' },
  { name: 'red', label: 'Red', light: '#b42318', dark: '#ff9a9e' },
  { name: 'green', label: 'Green', hint: 'use sparingly', light: '#3d6b10', dark: '#a3d45f' },
  { name: 'sky', label: 'Sky', light: '#0b6699', dark: '#6cc7fe' },
  { name: 'gold', label: 'Gold', light: '#8a5a00', dark: '#ffbd00' },
]
export const HIGHLIGHTS: readonly { name: HighlightName; label: string; light: { fill: string; ink: string }; dark: { fill: string; ink: string } }[] = [
  { name: 'gold', label: 'Gold', light: { fill: '#ffe08a', ink: '#0b1220' }, dark: { fill: '#ffbd00', ink: '#0b1220' } },
  { name: 'sky', label: 'Sky', light: { fill: '#cdeeff', ink: '#0b1220' }, dark: { fill: '#6cc7fe', ink: '#0b1220' } },
]
export type PageBackgrounds = Record<Theme, readonly string[]>
/** tokens.css names the light page backgrounds (page, cards, pale sky band) — read them from there, never copy them. */
export const LIGHT_BACKGROUND_TOKENS = ['--color-bg', '--color-surface', '--color-surface-2'] as const
/** The future dark page has no token yet; this is its planned background. Move it to tokens.css when the dark theme lands. */
export const DARK_PAGE_BACKGROUND = '#0e1420'

export const TEXT_COLOR_NAMES = TEXT_COLORS.filter((c) => c.name !== 'default').map((c) => c.name as TextColorName)
export const HIGHLIGHT_NAMES = HIGHLIGHTS.map((h) => h.name)
export const TEXT_COLOR_CLASSES: readonly string[] = TEXT_COLOR_NAMES.map((n) => `tc-${n}`)
export const HIGHLIGHT_CLASSES: readonly string[] = HIGHLIGHT_NAMES.map((n) => `hl-${n}`)

function fromClass<N extends string>(cls: string | null | undefined, prefix: string, names: readonly N[]): N | null {
  for (const c of (cls ?? '').split(/\s+/)) if (c.startsWith(prefix) && (names as readonly string[]).includes(c.slice(prefix.length))) return c.slice(prefix.length) as N
  return null
}
export const textColorFromClass = (cls: string | null | undefined) => fromClass(cls, 'tc-', TEXT_COLOR_NAMES)
export const highlightFromClass = (cls: string | null | undefined) => fromClass(cls, 'hl-', HIGHLIGHT_NAMES)

export function richColorVars(theme: Theme): Record<string, string> {
  const v: Record<string, string> = {}
  for (const c of TEXT_COLORS) v[`--rt-${c.name}`] = c[theme]
  for (const h of HIGHLIGHTS) {
    v[`--rt-hl-${h.name}`] = h[theme].fill
    v[`--rt-hl-${h.name}-ink`] = h[theme].ink
  }
  return v
}

export type ContrastCheck = { what: string; fg: string; bg: string; ratio: number }
/** Every text colour on every page background, and every highlight's ink on its fill, in both themes. */
export function richContrastChecks(backgrounds: PageBackgrounds): ContrastCheck[] {
  const out: ContrastCheck[] = []
  for (const theme of ['light', 'dark'] as const) {
    for (const bg of backgrounds[theme]) for (const c of TEXT_COLORS) out.push({ what: `${theme}: ${c.label} text on ${bg}`, fg: c[theme], bg, ratio: contrastRatio(c[theme], bg) })
    for (const h of HIGHLIGHTS) out.push({ what: `${theme}: ${h.label} highlight`, fg: h[theme].ink, bg: h[theme].fill, ratio: contrastRatio(h[theme].ink, h[theme].fill) })
  }
  return out
}

/** The side-panel editor lives in the admin document (no tokens.css there): light shades, scoped under the editor's .pe. */
export function richPanelCss(): string {
  const rules = TEXT_COLORS.filter((c) => c.name !== 'default').map((c) => `.pe .tc-${c.name}{color:${c.light}}`)
  for (const h of HIGHLIGHTS) rules.push(`.pe .hl-${h.name}{background:${h.light.fill};color:${h.light.ink}}`, `.pe .hl-${h.name} [class*="tc-"]{color:inherit}`)
  return rules.join('\n')
}
