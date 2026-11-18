import { ValidationError, type Endpoint } from 'payload'
import { hasRole } from '@/access/roles'
import { applyAirtimeEdit, planAirtimeEdit } from '@/lib/schedule/airtimeEdit'
import type { Airtime } from '@/lib/schedule/airtimes'
import { slugify, uniqueSlug } from '@/lib/shows/stubs'
import { STALE_MESSAGE } from '@/lib/site/staleSave'

/** POST /api/schedule/airtime — the calendar's one write path; every change lands on a show (spec §5). */
export const airtimeEndpoint: Endpoint = {
  path: '/schedule/airtime',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'Please sign in.' }, { status: 401 })
    if (!hasRole(req.user as never, 'admin', 'editor')) return Response.json({ error: 'Only admins and editors can change the schedule.' }, { status: 403 })
    const plan = planAirtimeEdit(await req.json?.().catch(() => null))
    if (!plan.ok) return Response.json({ error: plan.error }, { status: 400 })
    const r = plan.req
    try {
      if (r.op === 'add' && 'newShow' in r) {
        const { docs } = await req.payload.find({ collection: 'shows', depth: 0, pagination: false, overrideAccess: true, select: { slug: true } as never, req })
        const slug = uniqueSlug(slugify(r.newShow.name), new Set(docs.map((d) => String((d as { slug: string }).slug))))
        const doc = await req.payload.create({
          collection: 'shows', req, overrideAccess: false, user: req.user,
          data: { name: r.newShow.name, slug, producedBy: r.newShow.producedBy, network: r.newShow.network ?? undefined, visible: false, onDemandSource: 'none', airtimes: [r.airtime] } as never,
        })
        return Response.json({ ok: true, showId: doc.id })
      }
      const show = (await req.payload.findByID({ collection: 'shows', id: r.showId, depth: 0, overrideAccess: true, req }).catch(() => null)) as { id: number; updatedAt: string; airtimes?: Airtime[] | null } | null
      if (!show) return Response.json({ error: 'That show no longer exists. Reload the calendar.' }, { status: 404 })
      if (show.updatedAt !== r.base) return Response.json({ error: STALE_MESSAGE }, { status: 409 })
      const rows = applyAirtimeEdit(show.airtimes ?? [], r)
      if (!rows) return Response.json({ error: 'That airtime was already removed. Reload the calendar.' }, { status: 409 })
      await req.payload.update({ collection: 'shows', id: show.id, req, overrideAccess: false, user: req.user, data: { airtimes: rows } as never })
      return Response.json({ ok: true, showId: show.id })
    } catch (err) {
      if (err instanceof ValidationError) return Response.json({ error: err.data.errors.map((e) => e.message).join(' ') }, { status: 400 })
      req.payload.logger.error({ err: String((err as Error)?.message ?? err) }, 'airtime save failed')
      return Response.json({ error: 'Couldn’t save. Try again.' }, { status: 500 })
    }
  },
}
