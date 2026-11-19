import type { Endpoint, PayloadRequest } from 'payload'
import { hasRole } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { NEWS_PUBLISHERS, NEWS_TAG, NEWS_WRITERS } from '@/lib/news/types'
import { json } from './eventCalendar'

export const WIRE_ACTIONS = ['top', 'untop', 'feature', 'unfeature', 'hide', 'unhide'] as const
export type WireAction = (typeof WIRE_ACTIONS)[number]
const TWO_DAYS = 2 * 86_400_000

/** The change a Wire button makes. Top story lasts until `until` (if it's in the future), else two days. */
export function wireAction(action: WireAction, now: number, until?: string | null): Record<string, unknown> {
  switch (action) {
    case 'top': {
      const t = until ? Date.parse(until) : NaN
      return { topStoryUntil: new Date(Number.isFinite(t) && t > now ? t : now + TWO_DAYS).toISOString() }
    }
    case 'untop': return { topStoryUntil: null }
    case 'feature': return { featured: true }
    case 'unfeature': return { featured: false }
    case 'hide': return { hidden: true }
    case 'unhide': return { hidden: false }
    default: throw new Error(`Unknown wire action: ${String(action)}`)
  }
}

async function body(req: PayloadRequest): Promise<Record<string, unknown>> {
  try { const b = await (req as unknown as { json: () => Promise<unknown> }).json(); return b && typeof b === 'object' ? (b as Record<string, unknown>) : {} } catch { return {} }
}
const itemId = (req: PayloadRequest) => { const n = Number(req.routeParams?.id); return Number.isInteger(n) && n > 0 ? n : null }

/** POST /api/news/wire/:id {action, until?} — Top story / Feature / Hide (editors and admins). */
export const wireActionEndpoint: Endpoint = {
  path: '/news/wire/:id', method: 'post',
  handler: async (req) => {
    if (!req.user) return json({ error: 'Sign in' }, 401)
    if (!hasRole(req.user as never, ...NEWS_PUBLISHERS)) return json({ error: 'Only editors and admins can do that.' }, 403)
    const id = itemId(req)
    const b = await body(req)
    if (!id || !WIRE_ACTIONS.includes(b.action as WireAction)) return json({ error: 'Bad request' }, 400)
    const data = wireAction(b.action as WireAction, Date.now(), typeof b.until === 'string' ? b.until : null)
    const doc = await req.payload.update({ collection: 'wireItems', id, data, req, overrideAccess: false, depth: 0 })
    safeRevalidateTag(NEWS_TAG)
    return json({ ok: true, item: { id: doc.id, featured: doc.featured, hidden: doc.hidden, topStoryUntil: doc.topStoryUntil } })
  },
}

/** POST /api/news/wire/:id/story — "Write a CCM story from this": a draft with the item's headline and summary, linked back to it. */
export const wireStoryEndpoint: Endpoint = {
  path: '/news/wire/:id/story', method: 'post',
  handler: async (req) => {
    if (!req.user) return json({ error: 'Sign in' }, 401)
    if (!hasRole(req.user as never, ...NEWS_WRITERS)) return json({ error: 'Forbidden' }, 403)
    const id = itemId(req)
    if (!id) return json({ error: 'Bad request' }, 400)
    const item = (await req.payload.findByID({ collection: 'wireItems', id, depth: 0, req, overrideAccess: false })) as { id: number; title: string; summary?: string | null }
    const story = await req.payload.create({ collection: 'newsStories', req, overrideAccess: false, depth: 0,
      data: { headline: item.title, summary: (item.summary || item.title).slice(0, 400), status: 'draft', basedOn: item.id } as never })
    // usedBy keeps the item past the 60-day clean-up. Writers can't edit wire items, so this one is set by the server.
    await req.payload.update({ collection: 'wireItems', id, data: { usedBy: story.id }, req, overrideAccess: true, depth: 0 })
    return json({ id: story.id })
  },
}
