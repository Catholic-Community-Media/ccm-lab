import type { Endpoint, PayloadRequest } from 'payload'
import { hasRole } from '@/access/roles'
import { validateLayout, type PageLayout } from '@/lib/blocks/layout'
import type { PageWriteContext } from '@/lib/blocks/pageLayoutHook'
import { isStale, STALE_MESSAGE } from '@/lib/site/staleSave'

type Target = { kind: 'page'; id: number } | { kind: 'footerTop' }
type Plan = { ok: true; target: Target; layout: PageLayout; base: string; publish: boolean; autosave: boolean } | { ok: false; error: string }

export function planEditorSave(input: unknown): Plan {
  const b = (input ?? {}) as Record<string, unknown>
  const t = b.target as { kind?: string; id?: unknown } | undefined
  const target: Target | null = t?.kind === 'page' && typeof t.id === 'number' ? { kind: 'page', id: t.id } : t?.kind === 'footerTop' ? { kind: 'footerTop' } : null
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
        return Response.json({ ok: true, version: saved.updatedAt })
      }
      // Task 8 registers the footerTop global and removes this guard.
      if (!req.payload.globals.config.some((g) => (g.slug as string) === 'footerTop')) return Response.json({ error: 'Footer top isn’t available yet' }, { status: 400 })
      const current = (await req.payload.findGlobal({ slug: 'footerTop' as never, depth: 0, req, overrideAccess: false })) as { updatedAt?: string }
      if (isStale(plan.base, current?.updatedAt)) return Response.json({ error: STALE_MESSAGE, stale: true }, { status: 409 })
      const saved = (await req.payload.updateGlobal({ slug: 'footerTop' as never, data: { layout: plan.layout } as never, req, overrideAccess: false })) as { updatedAt: string }
      return Response.json({ ok: true, version: saved.updatedAt })
    } catch (err) {
      return Response.json({ error: errorText(err) }, { status: 400 })
    }
  },
}
