import type { Airing, EwtnEntry } from './types'

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(n) ? String.fromCodePoint(n) : m
    }
    return ENTITIES[e.toLowerCase()] ?? m
  })
}
const clean = (s: string | undefined) => decode((s ?? '').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim()

export function splitAiring(raw: string): { title: string; airing?: Airing } {
  const m = /^(.*?)\s*\((live|encore)\)\s*$/i.exec(raw)
  if (!m) return { title: raw }
  return { title: m[1], airing: m[2].toLowerCase() as Airing }
}

const iso = (s: string) => {
  const t = Date.parse(s)
  return Number.isFinite(t) ? new Date(t).toISOString() : null
}

export function parseEwtnSchedule(html: string): EwtnEntry[] {
  const out: EwtnEntry[] = []
  for (const block of html.split('class="schedule__entry"').slice(1)) {
    const time = /data-datetime="([^"]+)"\s+data-endtime="([^"]+)"/.exec(block)
    const rawTitle = clean(/class="schedule__title">([\s\S]*?)<\/div>/.exec(block)?.[1])
    if (!time || !rawTitle) continue
    const start = iso(time[1])
    const end = iso(time[2])
    if (!start || !end || end <= start) continue
    const host = clean(/class="schedule__sub-title">([\s\S]*?)<\/div>/.exec(block)?.[1])
    out.push({ start, end, ...splitAiring(rawTitle), ...(host ? { host } : {}) })
  }
  return out.sort((a, b) => a.start.localeCompare(b.start))
}
