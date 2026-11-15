import type { CollectionBeforeChangeHook } from 'payload'
import { ValidationError } from 'payload'
import { hasRole } from '@/access/roles'
import { adminBlocksChanged } from './adminGuard'
import { validateLayout } from './layout'
import { sanitizeLayout } from './sanitize'

/** req.context flags set by the page editor's save endpoint. */
export type PageWriteContext = { pageLayoutWrite?: boolean; pageAutosave?: boolean }

const refuse = (message: string) => new ValidationError({ errors: [{ path: 'layout', message }] })
const EMBED_ONLY = 'Only admins can add or change Embed modules'

/**
 * Pages beforeChange: the layout is validated, guarded and sanitized here.
 * - Signed-in saves change the layout only through the page editor (context.pageLayoutWrite). Any other signed-in
 *   write (the "Edit full settings" form, the board, REST) keeps the stored layout (the latest version's), so an older
 *   copy held by a form can't overwrite it.
 * - Seeds and scripts run without req.user and are trusted.
 * - editorAutosave marks a version written by the editor's autosave (context.pageAutosave); every other write clears it.
 */
export const pageLayoutBeforeChange: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (!data) return data
  const ctx = (req.context ?? {}) as PageWriteContext
  data.editorAutosave = ctx.pageLayoutWrite === true && ctx.pageAutosave === true
  if (data.layout === undefined) return data
  if (req.user && ctx.pageLayoutWrite !== true) {
    // Put back the stored value (Payload already filled omitted fields from it; a draft version stores only what `data` holds).
    if (originalDoc && 'layout' in originalDoc) data.layout = originalDoc.layout
    else delete data.layout
    return data
  }
  const nonAdmin = !!req.user && !hasRole(req.user as { role?: string } | null, 'admin')
  const old = originalDoc?.layout ? validateLayout(originalDoc.layout) : null
  const prev = old?.ok ? old.layout : null
  if (data.layout === null) {
    if (nonAdmin && adminBlocksChanged(null, prev)) throw refuse(EMBED_ONLY)
    return data
  }
  const r = validateLayout(data.layout)
  if (!r.ok) throw refuse(r.error)
  if (nonAdmin && adminBlocksChanged(r.layout, prev)) throw refuse(EMBED_ONLY)
  data.layout = sanitizeLayout(r.layout)
  return data
}

/**
 * Layout guard for the "no drafts" homes of a layout (Footer top, show extras): validates, applies the admin-only Embed rule
 * (including a `layout: null` that would clear an admin's Embed) and sanitizes. Mutates and returns `data`.
 * Seeds and scripts run without req.user and are trusted.
 */
export function guardLayoutData<T extends { layout?: unknown }>(data: T | undefined, originalDoc: { layout?: unknown } | undefined, req: { user?: unknown }): T | undefined {
  if (!data || data.layout === undefined) return data
  const nonAdmin = !!req.user && !hasRole(req.user as { role?: string } | null, 'admin')
  const old = originalDoc?.layout ? validateLayout(originalDoc.layout) : null
  const prev = old?.ok ? old.layout : null
  if (data.layout === null) {
    if (nonAdmin && adminBlocksChanged(null, prev)) throw refuse(EMBED_ONLY)
    return data
  }
  const r = validateLayout(data.layout)
  if (!r.ok) throw refuse(r.error)
  if (nonAdmin && adminBlocksChanged(r.layout, prev)) throw refuse(EMBED_ONLY)
  data.layout = sanitizeLayout(r.layout)
  return data
}
