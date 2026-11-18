import { addDataAndFileToRequest, type Endpoint, type Payload, type PayloadRequest } from 'payload'
import { earlySpam } from '@/lib/forms/spam'
import { clientIp, rateLimit as defaultRateLimit } from '@/lib/site/secure'
import { chicagoToday } from '@/lib/schedule/chicago'
import { validateSubmission } from '@/lib/events/submission'
import { prepareUpload } from '@/lib/events/upload'

const noStore = { 'Cache-Control': 'private, no-store' }
export const json = (body: unknown, status = 200, headers: Record<string, string> = noStore) => Response.json(body, { status, headers })

type SubmitDeps = { now: () => number; today: () => string; rateLimit: (key: string) => boolean; send: (payload: Payload, id: number) => Promise<unknown>; parse: (req: PayloadRequest) => Promise<void> }
export function createEventSubmitHandler(deps: SubmitDeps) {
  return async (req: PayloadRequest): Promise<Response> => {
    if (!deps.rateLimit(`events:${clientIp(req as unknown as Request)}`)) return json({ error: 'Please try again in a few minutes.' }, 429)
    try { await deps.parse(req) } catch { return json({ errors: { _form: 'Something went wrong. Please try again.' } }, 400) }
    const b = (req.data ?? {}) as Record<string, unknown>
    if (earlySpam({ hp: b.hp, t: b.t, now: deps.now() }) === 'drop') return json({ ok: true })
    const v = validateSubmission(b.data, deps.today())
    if (!v.ok) return json({ errors: v.errors }, 400)
    const f = req.file as { data: Buffer; name: string; size: number } | undefined
    let fileId: number | null = null
    if (f && f.size > 0) {
      const up = await prepareUpload(f)
      if (!up.ok) return json({ errors: { file: up.error } }, 400)
      const saved = await req.payload.create({ collection: 'eventFiles', overrideAccess: true, depth: 0, data: {}, file: up.file })
      fileId = saved.id as number
    }
    const doc = await req.payload.create({ collection: 'events', overrideAccess: true, depth: 0, data: { ...v.data, ...(fileId ? { submittedFile: fileId } : {}) } as never })
    if (fileId) await req.payload.update({ collection: 'eventFiles', id: fileId, overrideAccess: true, depth: 0, data: { event: doc.id } })
    try { await deps.send(req.payload, doc.id as number) } catch (err) { req.payload.logger?.error?.({ err }, 'event email crashed') }
    return json({ ok: true })
  }
}

export const eventSubmitEndpoint: Endpoint = {
  path: '/event-calendar/submit', method: 'post',
  handler: createEventSubmitHandler({ now: Date.now, today: chicagoToday, rateLimit: defaultRateLimit, parse: addDataAndFileToRequest as never,
    send: async (payload, id) => (await import('@/lib/events/send')).sendEventEmail(payload, id) }),
}

export const eventRangeEndpoint: Endpoint = {
  path: '/event-calendar/range', method: 'get',
  handler: async (req) => {
    const u = new URL(req.url ?? '', 'http://localhost')
    const { parseRange, getRange } = await import('@/lib/events/queries')
    const r = parseRange({ from: u.searchParams.get('from'), to: u.searchParams.get('to'), kind: u.searchParams.get('kind') })
    if ('error' in r) return json({ error: r.error }, 400)
    const events = (await getRange(r.from, r.to, r.kind)).map(({ status: _s, source: _src, updatedAt: _u, ...pub }) => pub)
    return json({ events }, 200, { 'Cache-Control': 'public, max-age=60, s-maxage=300' })
  },
}

export const eventIcsEndpoint: Endpoint = {
  path: '/event-calendar/ics/:slug', method: 'get',
  handler: async (req) => {
    const slug = String(req.routeParams?.slug ?? '')
    const { getEventBySlug } = await import('@/lib/events/queries')
    const { eventsToIcs } = await import('@/lib/events/ics')
    const found = await getEventBySlug(slug)
    if (!found || found.event.status !== 'published') return json({ error: 'Not found' }, 404)
    const body = eventsToIcs([found.event], { name: found.event.title, siteUrl: process.env.SITE_URL || 'https://catholiccommunityradio.org', now: Date.now() })
    return new Response(body, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${slug}.ics"`, 'Cache-Control': 'public, max-age=300' } })
  },
}
