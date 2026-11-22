export function parseHex(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) throw new Error(`Not a #rrggbb color: ${hex}`)
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const channel = (c: number) => {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

export function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** WCAG 2.x contrast ratio; NaN if either value isn't #rrggbb. */
export function contrastRatio(a: string, b: string): number {
  try {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  } catch {
    return Number.NaN
  }
}

/** Custom properties declared in the first :root { … } block of a stylesheet. */
export function parseRootTokens(css: string): Record<string, string> {
  const block = /:root\s*\{([\s\S]*?)\}/.exec(css)?.[1] ?? ''
  const out: Record<string, string> = {}
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim()
  return out
}

/** Custom properties of every top-level `selector { … }` block whose selector is exactly `selector` (later blocks win).
 *  Comments and blocks nested in `@media { … }` are ignored. */
export function parseBlockTokens(css: string, selector: string): Record<string, string> {
  const out: Record<string, string> = {}
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  for (const m of src.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].trim() !== selector) continue
    for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[d[1]] = d[2].trim()
  }
  return out
}

/** Custom properties inside `@media (prefers-color-scheme: dark) { :root { … } }` (the site dark palette). Comments ignored. */
export function parseDarkTokens(css: string): Record<string, string> {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const m = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(src)
  const out: Record<string, string> = {}
  for (const t of (m?.[1] ?? '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[t[1]] = t[2].trim()
  return out
}
