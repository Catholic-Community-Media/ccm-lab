import type { Endpoint } from 'payload'
import { hasRole } from '@/access/roles'
import { ShowNotFoundError, fillFromEwtn } from '@/lib/shows/ewtnSync'

export const ewtnFillEndpoint: Endpoint = {
  path: '/:id/ewtn-fill',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'Please sign in.' }, { status: 401 })
    if (!hasRole(req.user as never, 'admin', 'editor')) return Response.json({ error: 'Only admins and editors can do this.' }, { status: 403 })
    const id = req.routeParams?.id as string | undefined
    if (!id) return Response.json({ error: 'Missing show id' }, { status: 400 })
    try {
      const r = await fillFromEwtn(req.payload, id)
      return Response.json({ ok: true, filled: r.filled })
    } catch (err) {
      const msg = String((err as Error)?.message ?? err).slice(0, 300)
      if (err instanceof ShowNotFoundError) return Response.json({ error: msg }, { status: 404 })
      return Response.json({ error: msg }, { status: /slug|only for EWTN/.test(msg) ? 400 : 502 })
    }
  },
}
