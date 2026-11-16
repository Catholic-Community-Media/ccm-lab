import type { Where } from 'payload'

export const EDIT_LOG = 'editLog' as const
/** Rows kept; the oldest beyond this are pruned on every new row. */
export const EDIT_LOG_KEEP = 500
export const EDIT_TARGETS = ['page', 'show', 'announcement'] as const
export const EDIT_ACTIONS = ['draft', 'publish', 'autosave'] as const
export type EditTarget = (typeof EDIT_TARGETS)[number]
export type EditAction = (typeof EDIT_ACTIONS)[number]
export const ANNOUNCEMENT_LABEL = 'Announcement bar'

export type EditEntry = { user: number | string; target: EditTarget; targetId: number | null; label: string; action: EditAction }
/** A stored row: `user` is an id at depth 0, the user doc at depth 1, null if the account was deleted. */
export type EditLogRow = {
  id: number | string
  target: EditTarget
  targetId?: number | null
  label: string
  action: EditAction
  user?: number | string | { id: number | string; name?: string | null; email?: string | null } | null
  createdAt: string
  updatedAt: string
}

/** One key per edited thing, shared by Home and the picker: 'page:3', 'show:5', 'announcement'. */
export const editKey = (target: EditTarget, targetId: number | string | null | undefined): string =>
  target === 'announcement' ? 'announcement' : `${target}:${targetId}`

type SaveTarget = { kind: 'page' | 'show'; id: number } | { kind: 'footerTop' }

/** The log entry for one page-editor save. Show pages and the announcement bar only publish. */
export function editEntry(target: SaveTarget, flags: { publish: boolean; autosave: boolean }, user: number | string, label: string): EditEntry {
  const action: EditAction = flags.publish ? 'publish' : flags.autosave ? 'autosave' : 'draft'
  if (target.kind === 'footerTop') return { user, target: 'announcement', targetId: null, label: ANNOUNCEMENT_LABEL, action }
  return { user, target: target.kind, targetId: target.id, label, action }
}

type Base = { overrideAccess: true; req?: unknown }
/** The four Payload calls recordEdit makes (cast `req.payload` to this at the call site). */
export type EditLogPayload = {
  find: (a: { collection: typeof EDIT_LOG; where?: Where; sort?: string; limit?: number; depth?: number } & Base) => Promise<{ docs: { id: number | string; action?: string | null }[] }>
  create: (a: { collection: typeof EDIT_LOG; data: Record<string, unknown>; depth?: number } & Base) => Promise<unknown>
  update: (a: { collection: typeof EDIT_LOG; id: number | string; data: Record<string, unknown>; depth?: number } & Base) => Promise<unknown>
  delete: (a: { collection: typeof EDIT_LOG; where: Where } & Base) => Promise<unknown>
  count: (a: { collection: typeof EDIT_LOG } & Base) => Promise<{ totalDocs: number }>
}

/**
 * Adds a save to the log. An autosave replaces the same user's latest row for the same target when that row is itself an
 * autosave (its updatedAt moves forward), so a long editing session is one row. Every new row prunes the log to `keep`.
 */
export async function recordEdit(payload: EditLogPayload, entry: EditEntry, opts: { req?: unknown; keep?: number } = {}): Promise<void> {
  const base: Base = { overrideAccess: true, req: opts.req }
  if (entry.action === 'autosave') {
    const where: Where = {
      and: [
        { user: { equals: entry.user } },
        { target: { equals: entry.target } },
        entry.targetId == null ? { targetId: { exists: false } } : { targetId: { equals: entry.targetId } },
      ],
    }
    const { docs } = await payload.find({ collection: EDIT_LOG, where, sort: '-updatedAt', limit: 1, depth: 0, ...base })
    const last = docs[0]
    if (last && last.action === 'autosave') {
      await payload.update({ collection: EDIT_LOG, id: last.id, data: { label: entry.label }, depth: 0, ...base })
      return
    }
  }
  await payload.create({ collection: EDIT_LOG, data: { ...entry }, depth: 0, ...base })
  await prune(payload, opts.keep ?? EDIT_LOG_KEEP, base)
}

async function prune(payload: EditLogPayload, keep: number, base: Base) {
  const { totalDocs } = await payload.count({ collection: EDIT_LOG, ...base })
  if (totalDocs <= keep) return
  const { docs } = await payload.find({ collection: EDIT_LOG, sort: 'updatedAt', limit: totalDocs - keep, depth: 0, ...base })
  if (docs.length) await payload.delete({ collection: EDIT_LOG, where: { id: { in: docs.map((d) => d.id) } }, ...base })
}
