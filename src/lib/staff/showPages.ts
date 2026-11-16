import { editKey } from '@/lib/editLog/record'
import { editorHref } from './editorNav'
import { editedText, type LastEdit } from './recent'

export type ShowDoc = { id: number; name: string; slug: string; artwork?: number | { url?: string | null; sizes?: { thumb?: { url?: string | null } } } | null; artworkUrl?: string | null }
export type ShowRow = { id: number; name: string; slug: string; artwork: string | null; status: 'Has extras' | 'Empty'; edited: string; href: string }

const artworkOf = (s: ShowDoc): string | null =>
  (s.artwork && typeof s.artwork === 'object' ? s.artwork.sizes?.thumb?.url ?? s.artwork.url ?? null : null) ?? s.artworkUrl ?? null

export function buildShowRows(shows: ShowDoc[], extras: { show: number | { id: number }; layout?: unknown }[], edits: Map<string, LastEdit>, now: number): ShowRow[] {
  const withExtras = new Set(
    extras
      .filter((e) => { const c = (e.layout as { content?: unknown } | null | undefined)?.content; return Array.isArray(c) && c.length > 0 })
      .map((e) => (typeof e.show === 'object' ? e.show.id : e.show)),
  )
  return [...shows]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((s) => ({
      id: s.id, name: s.name, slug: s.slug, artwork: artworkOf(s),
      status: withExtras.has(s.id) ? 'Has extras' : 'Empty',
      edited: editedText(edits.get(editKey('show', s.id)), null, now),
      href: editorHref({ kind: 'show', id: s.id }, 'shows'),
    }))
}
