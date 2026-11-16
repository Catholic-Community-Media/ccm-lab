import type { EditorTarget } from '@/components/admin/pageEditor/editorApi'

// Where the page editor was opened from, so ← Back can return there. Only these values; anything else means Home.
export const FROM_VALUES = ['home', 'picker', 'board', 'shows', 'form', 'public'] as const
export type From = (typeof FROM_VALUES)[number]
export const parseFrom = (v: unknown): From => (typeof v === 'string' && (FROM_VALUES as readonly string[]).includes(v) ? (v as From) : 'home')

/** The target goes first (`?page=3&from=…`). */
export function editorHref(t: EditorTarget, from: From): string {
  const q = t.kind === 'page' ? `page=${t.id}` : t.kind === 'show' ? `show=${t.id}` : 'zone=footer-top'
  return `/admin/page-editor?${q}&from=${from}`
}

export type BackLink = { href: string; label: string }
/** Fixed admin paths, or the editor's own view link (built by PageEditorView from the doc) for `public`. */
export function backLink(from: From, t: EditorTarget, viewHref: string | null): BackLink {
  if (from === 'picker') return { href: '/admin/pages-picker', label: 'Back to Page editor' }
  if (from === 'board') return { href: '/admin/site', label: 'Back to Menu & pages' }
  if (from === 'shows') return { href: '/admin/show-pages', label: 'Back to Show pages' }
  if (from === 'form' && t.kind === 'page') return { href: `/admin/collections/pages/${t.id}`, label: 'Back to the page settings' }
  if (from === 'form' && t.kind === 'show') return { href: `/admin/collections/shows/${t.id}`, label: 'Back to the show settings' }
  if (from === 'public' && viewHref) return { href: viewHref, label: 'Back to the page' }
  return { href: '/admin', label: 'Back to Home' }
}

export const editorTitle = (t: EditorTarget, name: string): string =>
  t.kind === 'page' ? `Page · ${name}` : t.kind === 'show' ? `Show page · ${name}` : 'Announcement bar'

export const editorHint = (t: EditorTarget): string =>
  t.kind === 'page' ? 'Changes go live when you Publish. Save draft keeps them private.' : 'Changes go live when you Publish.'
