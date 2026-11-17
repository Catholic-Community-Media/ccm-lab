import { HIGHLIGHT_CLASSES, TEXT_COLOR_CLASSES } from '@/styles/richColors'

// Paste from Word / Google Docs keeps structure (bold, italic, lists, links, headings) and drops colours, fonts and sizes.
// Runs in the editor before ProseMirror parses the pasted HTML; the server sanitizer still has the last word.
const KEEP_STYLE = new Set(['font-weight', 'font-style', 'text-decoration', 'text-decoration-line', 'text-align'])
const OUR_CLASSES: readonly string[] = [...TEXT_COLOR_CLASSES, ...HIGHLIGHT_CLASSES]

function cleanStyle(style: string): string {
  return style
    .split(';')
    .map((d) => {
      const i = d.indexOf(':')
      return i < 0 ? null : ([d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim()] as const)
    })
    .filter((d): d is readonly [string, string] => !!d && KEEP_STYLE.has(d[0]) && d[1] !== '')
    .map(([p, v]) => `${p}:${v}`)
    .join(';')
}

/** Word pastes lists as <p style="mso-list:…"> with a fake bullet/number span; turn runs of them into <ul>/<ol>. */
function wordLists(html: string): string {
  const items = html.replace(/<p\b[^>]*mso-list:[^>]*>([\s\S]*?)<\/p>/gi, (_m, inner: string) => {
    const marker = /<span[^>]*mso-list:\s*Ignore[^>]*>([^<]*)/i.exec(inner)?.[1]?.trim() ?? ''
    const body = inner.replace(/<span[^>]*mso-list:\s*Ignore[^>]*>[\s\S]*?<\/span>(\s*<\/span>)?/i, '').trim()
    return `<li data-list="${/^[0-9a-z]{1,3}[.)]$/i.test(marker) ? 'ol' : 'ul'}">${body}</li>`
  })
  return items.replace(/(?:<li data-list="(?:ul|ol)">[\s\S]*?<\/li>\s*)+/g, (run) => {
    const kind = run.startsWith('<li data-list="ol"') ? 'ol' : 'ul'
    return `<${kind}>${run.replace(/ data-list="(?:ul|ol)"/g, '').replace(/<\/li>\s+<li/g, '</li><li').trim()}</${kind}>`
  })
}

export function cleanPastedHtml(html: string): string {
  let out = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(style|xml|title)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<(meta|link)\b[^>]*>/gi, '')
    .replace(/<\/?o:p\b[^>]*>/gi, '')
    .replace(/<!\[(?:if [^\]]*|endif)\]>/gi, '')
  out = wordLists(out)
  out = out.replace(/\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, (_m, d?: string, s?: string) => {
    const kept = cleanStyle(d ?? s ?? '')
    return kept ? ` style="${kept}"` : ''
  })
  out = out.replace(/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi, (_m, d?: string, s?: string, u?: string) => {
    const kept = (d ?? s ?? u ?? '').split(/\s+/).filter((c) => OUR_CLASSES.includes(c))
    return kept.length ? ` class="${kept.join(' ')}"` : ''
  })
  out = out.replace(/<\/?font\b[^>]*>/gi, '')
  for (let prev = ''; prev !== out; ) {
    prev = out
    out = out.replace(/<span>(?:\s|&nbsp;)*<\/span>/gi, '')
  }
  return out
}
