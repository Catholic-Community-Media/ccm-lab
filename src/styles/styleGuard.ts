/** Public CSS must use design tokens: no raw colours, font sizes or corner radii (tests/unit/styleGuard.test.ts). */
export type StyleViolation = { line: number; rule: 'color' | 'font-size' | 'radius'; text: string }

const OK_SIZE = /^(var\(--step-[-\d]+\)|inherit|1em|100%|smaller|larger)(\s*!important)?$/
const OK_RADIUS = /^(var\(--radius-(sm|md|lg)\)|0|50%|999px|inherit)$/
const COLOR = /#[0-9a-f]{3,8}\b|\b(rgb|rgba|hsl|hsla)\(\s*\d/i

export function findViolations(css: string): StyleViolation[] {
  const out: StyleViolation[] = []
  // Blank out comments but keep their newlines so line numbers stay right.
  const src = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
  src.split('\n').forEach((raw, i) => {
    for (const decl of raw.split(/[;{}]/)) {
      const [prop, ...rest] = decl.split(':')
      const p = prop?.trim().toLowerCase()
      const v = rest.join(':').trim()
      if (!p || !v || p.startsWith('--') || !/^[a-z-]+$/.test(p)) continue
      if (p === 'font-size') {
        if (!OK_SIZE.test(v)) out.push({ line: i + 1, rule: 'font-size', text: decl.trim() })
      } else if (/^border(-[a-z]+)*-radius$/.test(p)) {
        if (!v.replace(/\s*!important$/, '').split(/\s+/).every((x) => OK_RADIUS.test(x))) out.push({ line: i + 1, rule: 'radius', text: decl.trim() })
      } else if (COLOR.test(v)) out.push({ line: i + 1, rule: 'color', text: decl.trim() })
    }
  })
  return out
}
