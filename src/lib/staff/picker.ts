import { editKey } from '@/lib/editLog/record'
import type { CardRef, MenuTree } from '@/lib/site/menuTree'
import { editorHref } from './editorNav'
import { ANNOUNCEMENT_HREF } from './tools'
import { chipFor, type Chip, type PageStatus } from './pageStatus'
import { editedText, type LastEdit } from './recent'

export type PickerRow = { key: string; title: string; address: string; indent: boolean; chip: Chip | null; edited: string; href: string }
export type PickerGroup = { id: string; title: string; rows: PickerRow[] }
export type PickerShow = { id: number; name: string; slug: string }

/**
 * The board's tree as a list of things to edit: one group per menu column (board order, children indented), Quick Links,
 * Footer, Not in the menu (every page placed nowhere above), Show pages (A–Z), the Announcement bar. Pages appear once.
 */
export function buildPickerGroups(i: { tree: MenuTree; pages: PageStatus[]; shows: PickerShow[]; announcementOn: boolean; edits: Map<string, LastEdit>; now: number }): PickerGroup[] {
  const byId = new Map(i.pages.map((p) => [String(p.id), p]))
  const used = new Set<string>()
  const pageRow = (p: PageStatus, indent: boolean): PickerRow => ({
    key: `page:${p.id}`, title: p.name, address: `/${p.url}`, indent, chip: chipFor(p),
    edited: editedText(i.edits.get(editKey('page', p.id)), p.updatedAt, i.now), href: editorHref({ kind: 'page', id: p.id }, 'picker'),
  })
  const take = (r: CardRef): PageStatus | null => {
    const p = r.kind === 'page' ? byId.get(String(r.id)) : undefined
    if (!p || used.has(String(p.id))) return null
    used.add(String(p.id))
    return p
  }
  const rowsFor = (refs: CardRef[]): PickerRow[] => {
    const rows: PickerRow[] = []
    for (const r of refs) {
      const p = take(r)
      if (p) rows.push(pageRow(p, false))
      for (const c of r.children ?? []) {
        const cp = take(c)
        if (cp) rows.push(pageRow(cp, true))
      }
    }
    return rows
  }
  const groups: PickerGroup[] = []
  for (const col of i.tree.columns) {
    const rows = rowsFor([...(col.page ? [col.page] : []), ...col.loose, ...col.groups.flatMap((g) => g.cards)])
    if (rows.length) groups.push({ id: `col:${col.id}`, title: col.label, rows })
  }
  const quick = rowsFor(i.tree.quickLinks)
  if (quick.length) groups.push({ id: 'quick', title: 'Quick Links', rows: quick })
  const footer = rowsFor(i.tree.footer.flatMap((f) => f.cards))
  if (footer.length) groups.push({ id: 'footer', title: 'Footer', rows: footer })
  const rest = i.pages.filter((p) => !used.has(String(p.id))).sort((a, b) => a.name.localeCompare(b.name)).map((p) => pageRow(p, false))
  if (rest.length) groups.push({ id: 'unplaced', title: 'Not in the menu', rows: rest })
  const shows = [...i.shows].sort((a, b) => a.name.localeCompare(b.name)).map((s): PickerRow => ({
    key: `show:${s.id}`, title: s.name, address: `/shows/${s.slug}`, indent: false, chip: null,
    edited: editedText(i.edits.get(editKey('show', s.id)), null, i.now), href: editorHref({ kind: 'show', id: s.id }, 'picker'),
  }))
  if (shows.length) groups.push({ id: 'shows', title: 'Show pages', rows: shows })
  groups.push({
    id: 'announcement', title: 'Announcement bar',
    rows: [{
      key: 'announcement', title: 'Announcement bar', address: 'Under the header on every page', indent: false,
      chip: i.announcementOn ? { label: 'On', tone: 'live' } : { label: 'Off', tone: 'off' },
      edited: editedText(i.edits.get('announcement'), null, i.now), href: ANNOUNCEMENT_HREF,
    }],
  })
  return groups
}

/** Case-insensitive match on name or address; groups left empty are dropped. */
export function filterPicker(groups: PickerGroup[], query: string): PickerGroup[] {
  const q = query.trim().toLowerCase()
  if (!q) return groups
  return groups
    .map((g) => ({ ...g, rows: g.rows.filter((r) => r.title.toLowerCase().includes(q) || r.address.toLowerCase().includes(q)) }))
    .filter((g) => g.rows.length > 0)
}
