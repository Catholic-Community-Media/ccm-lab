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
