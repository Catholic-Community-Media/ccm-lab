const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' }

/** Named (common) and numeric HTML entities → characters; unknown ones are left as they are. */
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m
    }
    return NAMED[e.toLowerCase()] ?? m
  })
}

const stripTags = (s: string) => s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')
/** HTML → plain text, cut on a word boundary with an ellipsis when longer than `max`. Also handles entity-escaped HTML (`&lt;p&gt;…`). */
export function toPlain(html: string, max: number): string {
  const s = decodeEntities(stripTags(decodeEntities(stripTags(html)))).replace(/\s+/g, ' ').trim()
  if (s.length <= max) return s
  const cut = s.slice(0, max + 1).replace(/\s+\S*$/, '').trimEnd()
  return `${cut || s.slice(0, max)}…`
}

export function httpsUrl(v: string | null | undefined): string | null {
  const s = (v ?? '').trim()
  try { const u = new URL(s); return u.protocol === 'https:' ? u.toString() : null } catch { return null }
}

/** For de-dupe: host without www, path without trailing slash, no utm_* params, no hash. */
export function linkKey(url: string): string {
  try {
    const u = new URL(url)
    const host = u.hostname.toLowerCase().replace(/^www\./, '')
    for (const k of [...u.searchParams.keys()]) if (k.toLowerCase().startsWith('utm_')) u.searchParams.delete(k)
    const q = u.searchParams.toString()
    return `${host}${u.pathname.replace(/\/+$/, '')}${q ? `?${q}` : ''}`.toLowerCase()
  } catch { return url.toLowerCase() }
}

export const titleKey = (t: string) => decodeEntities(t).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()
