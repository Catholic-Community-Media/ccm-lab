import { normalizeTitle } from '@/lib/schedule/matchShow'

export const EWTN_SHOWS_URL = 'https://www.ewtn.com/radio/shows'
export const ewtnShowUrl = (slug: string) => `${EWTN_SHOWS_URL}/${slug}`
export const validateEwtnSlug = (v: unknown) =>
  !v || /^[a-z0-9-]+$/.test(String(v)) ? true : 'Use the EWTN slug only, e.g. called-to-communion (the last part of ewtn.com/radio/shows/…)'

export type EwtnShowInfo = { title?: string; imageUrl?: string; callIn?: string; description?: string; recent: { title: string; date: string }[] }
export type EwtnDirectoryEntry = { slug: string; name: string }

const decode = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
const text = (html: string) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
const meta = (html: string, prop: string) => html.match(new RegExp(`<meta property="${prop}" content="([^"]*)"`))?.[1]

export function parseEwtnShowPage(html: string): EwtnShowInfo {
  const info: EwtnShowInfo = { recent: [] }
  const og = meta(html, 'og:image')
  if (og) info.imageUrl = og.startsWith('//') ? `https:${og}` : og
  const title = meta(html, 'og:title')?.replace(/\s*\|\s*EWTN\s*$/, '')
  if (title) info.title = decode(title)

  const descIdx = html.search(/text__title[^>]*>\s*Description\s*</)
  if (descIdx >= 0) {
    const m = html.slice(descIdx).match(/<div class="text__description">([\s\S]*?)<\/div>/)
    if (m) {
      const body = m[1].replace(/<strong>[\s\S]*?<\/strong>/, '')
      const call = text(body).match(/^Call in:\s*([^|]+?)\s*\|\s*/)
      let desc = text(body)
      if (call) { info.callIn = call[1]; desc = desc.slice(call[0].length) }
      if (desc) info.description = desc
    }
  }

  const tiles = html.split(/data-media-id="/).slice(1)
  for (const t of tiles) {
    const titles = [...t.matchAll(/<div class="media-tile__title">([\s\S]*?)<\/div>/g)].map((x) => text(x[1]))
    const date = t.match(/<div class="media-tile__description">\s*(\d{4}-\d{2}-\d{2})\s*<\/div>/)?.[1]
    const epTitle = titles[1] ?? titles[0]
    if (epTitle && date) info.recent.push({ title: epTitle, date })
  }
  info.recent = info.recent.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
  return info
}

export function parseEwtnDirectory(html: string): EwtnDirectoryEntry[] {
  const out = new Map<string, string>()
  for (const m of html.matchAll(/href="\/radio\/shows\/([a-z0-9-]+)"[^>]*>\s*<img[^>]*alt="([^"]*)"/g)) {
    if (!out.has(m[1])) out.set(m[1], decode(m[2]))
  }
  return [...out].map(([slug, name]) => ({ slug, name }))
}

const looseTitle = (s: string) => normalizeTitle(s).replace(/^ewtn /, '').replace(/ radio$/, '')

export function matchDirectory(title: string, dir: EwtnDirectoryEntry[]): string | undefined {
  const n = looseTitle(title)
  return (dir.find((d) => looseTitle(d.name) === n) ?? dir.find((d) => looseTitle(d.slug.replace(/-/g, ' ')) === n))?.slug
}
