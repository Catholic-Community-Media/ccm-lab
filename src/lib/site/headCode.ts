export type HeadTag = { tag: 'meta' | 'link' | 'style' | 'script'; attrs: Record<string, string>; content?: string }

const ALLOWED = new Set(['meta', 'link', 'style', 'script'])
const VOID = new Set(['meta', 'link'])
const ERR = 'Only <meta>, <link>, <style> and <script> tags are allowed in head code'

function attrs(raw: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of raw.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? ''
  }
  return out
}

export function parseHeadCode(html: string): { tags: HeadTag[] } | { error: string } {
  const tags: HeadTag[] = []
  let rest = html.replace(/<!--[\s\S]*?-->/g, '').trim()
  while (rest) {
    const open = rest.match(/^<([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/)
    if (!open) return { error: ERR }
    const name = open[1].toLowerCase()
    if (!ALLOWED.has(name)) return { error: `${ERR} (found <${name}>)` }
    const a = attrs(open[2].replace(/\/\s*$/, ''))
    rest = rest.slice(open[0].length)
    if (VOID.has(name)) {
      tags.push({ tag: name as HeadTag['tag'], attrs: a })
    } else {
      const close = rest.toLowerCase().indexOf(`</${name}>`)
      if (close < 0) return { error: `Missing </${name}>` }
      const content = rest.slice(0, close).trim()
      tags.push({ tag: name as HeadTag['tag'], attrs: a, ...(content ? { content } : {}) })
      rest = rest.slice(close + name.length + 3)
    }
    rest = rest.trim()
  }
  return { tags }
}
