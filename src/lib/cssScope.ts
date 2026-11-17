/** Selector lists of every style rule, including rules inside @media/@supports/@container/@layer. Bodies of @font-face,
 *  @keyframes and other at-rules are skipped; comments are ignored. */
export function topLevelSelectors(css: string): string[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const out: string[] = []
  const closeOf = (open: number) => {
    let depth = 0
    for (let j = open; j < src.length; j++) {
      if (src[j] === '{') depth++
      else if (src[j] === '}' && --depth === 0) return j
    }
    return src.length
  }
  const walk = (from: number, to: number) => {
    let start = from
    for (let i = from; i < to; i++) {
      const ch = src[i]
      if (ch === ';' || ch === '}') { start = i + 1; continue }
      if (ch !== '{') continue
      const prelude = src.slice(start, i).trim()
      const close = closeOf(i)
      if (/^@(media|supports|container|layer)\b/.test(prelude)) walk(i + 1, close)
      else if (!prelude.startsWith('@') && prelude) out.push(...splitSelectors(prelude))
      i = close
      start = close + 1
    }
  }
  walk(0, src.length)
  return out
}

/** Splits a selector list at commas outside () and []. */
export function splitSelectors(list: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (const ch of list) {
    if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') depth--
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = '' } else cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

const THEME = /^html\[data-theme=(['"]?)(?:light|dark)\1\]\s*/
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')

/** True when the selector only matches inside the wrapper: it starts with `.prefix` (or `.prefix-…`/`.prefix__…`), optionally
 *  after Payload's html[data-theme] qualifier, or with body:has(.prefix…). `:root` only when allowed. */
export function isScoped(selector: string, prefix: string, opts: { allowRoot?: boolean } = {}): boolean {
  const s = selector.trim().replace(THEME, '')
  if (opts.allowRoot && /^:root\b/.test(s)) return true
  if (new RegExp(`^body:has\\(\\.${esc(prefix)}(?![\\w])`).test(s)) return true
  return new RegExp(`^\\.${esc(prefix)}(?:$|[\\s.:\\[>+~,_-])`).test(s)
}
