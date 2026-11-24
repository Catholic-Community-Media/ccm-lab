import { editKey, type EditLogRow } from '@/lib/editLog/record'
import { editorHref } from './editorNav'
import { ANNOUNCEMENT_HREF } from './tools'
import { firstNameOf, relativeTime } from './time'

export type LastEdit = { at: string; by: string }
export type RecentRow = { key: string; title: string; who: string; verb: string; when: string; href: string }

const VERB = { publish: 'published', draft: 'saved a draft', autosave: 'autosaved' } as const

function whoOf(user: EditLogRow['user'], me: number | string): string {
  if (user == null) return 'someone'
  const id = typeof user === 'object' ? user.id : user
  if (String(id) === String(me)) return 'you'
  return typeof user === 'object' ? firstNameOf(user) : 'someone'
}

function hrefOf(r: EditLogRow): string | null {
  if (r.target === 'announcement') return ANNOUNCEMENT_HREF
  if (r.targetId == null) return null
  return editorHref({ kind: r.target, id: r.targetId }, 'home')
}

/** `rows` newest first (sort -updatedAt). Each item appears once, with its latest action and author. */
export function buildRecentlyEdited(rows: EditLogRow[], userId: number | string, now: number, max = 8): RecentRow[] {
  const out: RecentRow[] = []
  const seen = new Set<string>()
  for (const r of rows) {
    const href = hrefOf(r)
    if (!href) continue
    // One row per item: the newest save wins (rows are newest first).
    const k = editKey(r.target, r.targetId)
    if (seen.has(k)) continue
    seen.add(k)
    out.push({ key: String(r.id), title: r.target === 'show' ? `${r.label} (show page)` : r.label, who: whoOf(r.user, userId), verb: VERB[r.action], when: relativeTime(r.updatedAt, now), href })
    if (out.length === max) break
  }
  return out
}

/** Newest edit per target ('page:3', 'show:5', 'announcement'); `rows` newest first. */
export function lastEditByTarget(rows: EditLogRow[], userId: number | string): Map<string, LastEdit> {
  const m = new Map<string, LastEdit>()
  for (const r of rows) {
    const k = editKey(r.target, r.targetId)
    if (!m.has(k)) m.set(k, { at: r.updatedAt, by: whoOf(r.user, userId) })
  }
  return m
}

export function editedText(edit: LastEdit | undefined, fallbackAt: string | null, now: number): string {
  if (edit) return `edited ${relativeTime(edit.at, now)} by ${edit.by}`
  return fallbackAt ? `edited ${relativeTime(fallbackAt, now)}` : ''
}
