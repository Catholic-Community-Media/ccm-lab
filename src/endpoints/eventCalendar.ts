import { addDataAndFileToRequest, type Endpoint, type Payload, type PayloadRequest } from 'payload'
import { earlySpam } from '@/lib/forms/spam'
import { clientIp, rateLimit as defaultRateLimit } from '@/lib/site/secure'
import { chicagoToday } from '@/lib/schedule/chicago'
import { validateSubmission } from '@/lib/events/submission'
import { prepareUpload } from '@/lib/events/upload'
import { hasRole } from '@/access/roles'
import { isStale, STALE_MESSAGE } from '@/lib/site/staleSave'
import { planDelete, planMove } from '@/lib/events/seriesEdit'
import { canEditEvent, contributorEventData, isContributorOnly } from '@/lib/events/ownership'
import { EVENT_STAFF, EVENT_WRITERS, type EventDoc, type EventOps, type MoveMode } from '@/lib/events/types'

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


const MODES: MoveMode[] = ['this', 'following', 'all']
const okTime = (v: unknown): v is string => typeof v === 'string' && Number.isFinite(Date.parse(v))
const YMD = /^\d{4}-\d{2}-\d{2}$/
async function body(req: PayloadRequest): Promise<Record<string, unknown>> {
  try { const b = await (req as unknown as { json: () => Promise<unknown> }).json(); return b && typeof b === 'object' ? (b as Record<string, unknown>) : {} } catch { return {} }
}
function guard(req: PayloadRequest, roles: readonly string[] = EVENT_STAFF): Response | null {
  if (!req.user) return json({ error: 'Sign in' }, 401)
  if (!hasRole(req.user as never, ...(roles as typeof EVENT_STAFF))) return json({ error: 'Forbidden' }, 403)
  return null
}
const forbidden = (req: PayloadRequest, ev: EventDoc & { createdBy?: number | { id: number } | null }) => (canEditEvent(req.user as never, ev) ? null : json({ error: 'Forbidden' }, 403))

export async function applyOps(payload: Payload, ops: EventOps, req: PayloadRequest): Promise<{ created?: number }> {
  if (ops.delete != null) { await payload.delete({ collection: 'events', id: ops.delete, req, overrideAccess: false }); return {} }
  if (ops.update) await payload.update({ collection: 'events', id: ops.update.id, data: ops.update.data as never, req, overrideAccess: false, depth: 0 })
  if (ops.create) { const c = await payload.create({ collection: 'events', data: ops.create as never, req, overrideAccess: false, depth: 0 }); return { created: c.id as number } }
  return {}
}

export const eventQuickEndpoint: Endpoint = {
  path: '/event-calendar/quick', method: 'post',
  handler: async (req) => {
    const g = guard(req, EVENT_WRITERS); if (g) return g
    const b = await body(req)
    const title = typeof b.title === 'string' ? b.title.trim().slice(0, 150) : ''
    if (!title || !okTime(b.start) || !okTime(b.end)) return json({ error: 'Give a title and times.' }, 400)
    const { toStored } = await import('@/lib/events/recur')
    const t = toStored({ start: b.start, end: b.end, allDay: b.allDay === true })
    const data = { title, kind: b.kind === 'ccm' ? 'ccm' : 'community', status: 'draft', source: 'staff', repeat: 'none', allDay: b.allDay === true, ...t }
    const doc = await req.payload.create({ collection: 'events', req, overrideAccess: false, depth: 0,
      data: (isContributorOnly(req.user as never) ? contributorEventData(data) : data) as never })
    return json({ id: doc.id })
  },
}

export const eventMoveEndpoint: Endpoint = {
  path: '/event-calendar/move', method: 'post',
  handler: async (req) => {
    const g = guard(req, EVENT_WRITERS); if (g) return g
    const b = await body(req)
    const id = Number(b.id)
    if (!Number.isInteger(id) || !okTime(b.start) || !okTime(b.end) || typeof b.occurrenceDate !== 'string' || !YMD.test(b.occurrenceDate) || !MODES.includes(b.mode as MoveMode)) return json({ error: 'Bad request' }, 400)
    const ev = (await req.payload.findByID({ collection: 'events', id, depth: 0, req, overrideAccess: false })) as unknown as EventDoc
    const f = forbidden(req, ev); if (f) return f
    if (isStale(b.base, ev.updatedAt)) return json({ error: STALE_MESSAGE }, 409)
    const ops = planMove({ event: ev, occurrenceDate: b.occurrenceDate, start: b.start, end: b.end, allDay: b.allDay === true, mode: b.mode as MoveMode })
    return json({ ok: true, ...(await applyOps(req.payload, ops, req)) })
  },
}

export const eventDeleteEndpoint: Endpoint = {
  path: '/event-calendar/delete', method: 'post',
  handler: async (req) => {
    const g = guard(req, EVENT_WRITERS); if (g) return g
    const b = await body(req)
    const id = Number(b.id)
    if (!Number.isInteger(id) || typeof b.occurrenceDate !== 'string' || !YMD.test(b.occurrenceDate) || !MODES.includes(b.mode as MoveMode)) return json({ error: 'Bad request' }, 400)
    const ev = (await req.payload.findByID({ collection: 'events', id, depth: 0, req, overrideAccess: false })) as unknown as EventDoc
    const f = forbidden(req, ev); if (f) return f
    if (isStale(b.base, ev.updatedAt)) return json({ error: STALE_MESSAGE }, 409)
    await applyOps(req.payload, planDelete({ event: ev, occurrenceDate: b.occurrenceDate, mode: b.mode as MoveMode }), req)
    return json({ ok: true })
  },
}

export const eventAdminRangeEndpoint: Endpoint = {
  path: '/event-calendar/admin-range', method: 'get',
  handler: async (req) => {
    const g = guard(req, EVENT_WRITERS); if (g) return g
    const u = new URL(req.url ?? '', 'http://localhost')
    const { parseRange, getAdminRange } = await import('@/lib/events/queries')
    const r = parseRange({ from: u.searchParams.get('from'), to: u.searchParams.get('to') })
    if ('error' in r) return json({ error: r.error }, 400)
    const user = req.user as never
    const all = await getAdminRange(req.payload, r.from, r.to)
    // A contributor sees published events plus their own drafts; each item says whether this user may drag it.
    const events = all.filter((e) => e.status === 'published' || canEditEvent(user, e)).map((e) => ({ ...e, editable: canEditEvent(user, e) }))
    return json({ events })
  },
}

export const eventUseImageEndpoint: Endpoint = {
  path: '/event-calendar/use-image', method: 'post',
  handler: async (req) => {
    const g = guard(req); if (g) return g
    const id = Number((await body(req)).id)
    if (!Number.isInteger(id)) return json({ error: 'Bad request' }, 400)
    const ev = (await req.payload.findByID({ collection: 'events', id, depth: 1, req, overrideAccess: false })) as unknown as EventDoc & { submittedFile?: { id: number; mimeType?: string; filename?: string; prefix?: string } | null }
    const f = ev.submittedFile
    if (!f || typeof f !== 'object' || !f.mimeType?.startsWith('image/') || !f.filename) return json({ error: 'There’s no submitted image to use.' }, 400)
    const { readEventFile } = await import('@/lib/events/files')
    const data = await readEventFile({ filename: f.filename, prefix: f.prefix })
    const media = await req.payload.create({ collection: 'media', req, overrideAccess: false, depth: 0, data: { alt: ev.title } as never,
      file: { data, mimetype: f.mimeType, name: f.filename.replace(/^submission-/, 'event-'), size: data.length } })
    await req.payload.update({ collection: 'events', id, req, overrideAccess: false, depth: 0, data: { image: media.id } as never })
    return json({ mediaId: media.id })
  },
}
