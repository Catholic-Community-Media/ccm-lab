import type { Endpoint, PayloadRequest } from 'payload'
import { hasRole } from '@/access/roles'
import { validateLayout, type PageLayout } from '@/lib/blocks/layout'
import type { PageWriteContext } from '@/lib/blocks/pageLayoutHook'
import { isStale, STALE_MESSAGE } from '@/lib/site/staleSave'
import { ANNOUNCEMENT_LABEL, editEntry, recordEdit, type EditLogPayload } from '@/lib/editLog/record'

type Target = { kind: 'page'; id: number } | { kind: 'footerTop' } | { kind: 'show'; id: number }
type Plan = { ok: true; target: Target; layout: PageLayout; base: string; publish: boolean; autosave: boolean } | { ok: false; error: string }

export function planEditorSave(input: unknown): Plan {
  const b = (input ?? {}) as Record<string, unknown>
  const t = b.target as { kind?: string; id?: unknown } | undefined
  const target: Target | null = t?.kind === 'page' && typeof t.id === 'number' ? { kind: 'page', id: t.id } : t?.kind === 'footerTop' ? { kind: 'footerTop' } : t?.kind === 'show' && typeof t.id === 'number' ? { kind: 'show', id: t.id } : null
  if (!target) return { ok: false, error: 'Nothing to save' }
  if (typeof b.base !== 'string' || !b.base) return { ok: false, error: STALE_MESSAGE }
  const v = validateLayout(b.layout)
  if (!v.ok) return { ok: false, error: v.error }
  const publish = b.publish === true
  // Only a page draft can be an autosave.
  return { ok: true, target, layout: v.layout, base: b.base, publish, autosave: target.kind === 'page' && !publish && b.autosave === true }
}

/** The page's latest version when it was written by the editor's autosave (and is still a draft): the next autosave replaces it. */
async function previousAutosave(req: PayloadRequest, id: number): Promise<number | string | null> {
  const { docs } = await req.payload.db.findVersions({ collection: 'pages', where: { parent: { equals: id } }, sort: '-updatedAt', limit: 1, pagination: false, req })
  const v = docs[0] as { id: number | string; version?: { _status?: string; editorAutosave?: boolean | null } } | undefined
  return v && v.version?._status === 'draft' && v.version.editorAutosave === true ? v.id : null
}

/** Adds the save to the edit log. Never fails the save: a log error is only logged. */
async function logEdit(req: PayloadRequest, plan: Extract<Plan, { ok: true }>, label: string) {
  try {
    await recordEdit(req.payload as unknown as EditLogPayload, editEntry(plan.target, plan, req.user!.id, label), { req })
  } catch (err) {
    req.payload.logger.error(`edit log write failed: ${err instanceof Error ? err.message : err}`)
  }
}

const errorText = (err: unknown) => {
  const e = err as { message?: string; data?: { errors?: { message?: string }[] } }
  return e?.data?.errors?.map((x) => x.message).filter(Boolean).join('; ') || e?.message || 'Something went wrong'
}

export const pageEditorSaveEndpoint: Endpoint = {
  path: '/page-editor/save',
  method: 'post',
  handler: async (req: PayloadRequest) => {
    if (!req.user) return Response.json({ error: 'Sign in required' }, { status: 401 })
    if (!hasRole(req.user as { role?: string | null }, 'admin', 'editor')) return Response.json({ error: 'Not allowed' }, { status: 403 })
    const body = await (req as unknown as { json: () => Promise<unknown> }).json().catch(() => null)
    const plan = planEditorSave(body)
    if (!plan.ok) return Response.json({ error: plan.error, stale: plan.error === STALE_MESSAGE || undefined }, { status: plan.error === STALE_MESSAGE ? 409 : 400 })
    try {
      if (plan.target.kind === 'page') {
        const current = await req.payload.findByID({ collection: 'pages', id: plan.target.id, draft: true, depth: 0, req, overrideAccess: false })
        if (isStale(plan.base, current.updatedAt)) return Response.json({ error: STALE_MESSAGE, stale: true }, { status: 409 })
        // Autosaves replace the previous autosave version instead of piling up, so they never push older versions
        // (the last published one included) out of the 25 kept. Save draft and Publish always add a version.
        const replace = plan.autosave ? await previousAutosave(req, plan.target.id) : null
        const saved = await req.payload.update({
          collection: 'pages', id: plan.target.id, req, overrideAccess: false, draft: !plan.publish,
          // Only page-editor saves may change a page's layout (see pageLayoutBeforeChange).
          context: { pageLayoutWrite: true, pageAutosave: plan.autosave } satisfies PageWriteContext,
          data: { layout: plan.layout, _status: plan.publish ? 'published' : 'draft' } as never,
        })
        // The new version is now the latest; the replaced one is a plain older row. If deleting it fails, history just keeps one extra.
        if (replace !== null) await req.payload.db.deleteVersions({ collection: 'pages', where: { id: { equals: replace } }, req }).catch(() => undefined)
        await logEdit(req, plan, current.name)
        return Response.json({ ok: true, version: saved.updatedAt })
      }
      if (plan.target.kind === 'show') {
        const showId = plan.target.id
        // The show must be visible to this user (overrideAccess: false), then find its extras doc, if any.
        const show = (await req.payload.findByID({ collection: 'shows', id: showId, depth: 0, req, overrideAccess: false })) as { name: string }
        const found = await req.payload.find({ collection: 'showExtras', where: { show: { equals: showId } }, limit: 1, depth: 0, pagination: false, req, overrideAccess: false })
        const existing = found.docs[0] as { id: number; updatedAt: string } | undefined
        if (isStale(plan.base, existing?.updatedAt)) return Response.json({ error: STALE_MESSAGE, stale: true }, { status: 409 })
        let saved: { updatedAt: string }
        if (existing) {
          saved = (await req.payload.update({ collection: 'showExtras', id: existing.id, data: { layout: plan.layout } as never, req, overrideAccess: false })) as { updatedAt: string }
        } else {
          try {
            saved = (await req.payload.create({ collection: 'showExtras', data: { show: showId, layout: plan.layout } as never, req, overrideAccess: false })) as { updatedAt: string }
          } catch (err) {
            // Two first saves raced: the other one won (unique show), so this tab is stale, not broken.
            const now = await req.payload.find({ collection: 'showExtras', where: { show: { equals: showId } }, limit: 1, depth: 0, pagination: false, req })
            if (now.docs.length) return Response.json({ error: STALE_MESSAGE, stale: true }, { status: 409 })
            throw err
          }
        }
        await logEdit(req, plan, show.name)
        return Response.json({ ok: true, version: saved.updatedAt })
      }
      const current = (await req.payload.findGlobal({ slug: 'footerTop', depth: 0, req, overrideAccess: false })) as { updatedAt?: string }
      if (isStale(plan.base, current?.updatedAt)) return Response.json({ error: STALE_MESSAGE, stale: true }, { status: 409 })
      const saved = (await req.payload.updateGlobal({ slug: 'footerTop', data: { layout: plan.layout } as never, req, overrideAccess: false })) as { updatedAt: string }
      await logEdit(req, plan, ANNOUNCEMENT_LABEL)
      return Response.json({ ok: true, version: saved.updatedAt })
    } catch (err) {
      return Response.json({ error: errorText(err) }, { status: 400 })
    }
  },
}
