import type { Endpoint, PayloadRequest } from 'payload'
import { clientIp, rateLimit as defaultRateLimit } from '@/lib/site/secure'
import { sendSubmissionEmail as defaultSend } from '@/lib/forms/send'
import { earlySpam, tooManyLinks } from '@/lib/forms/spam'
import { validateAnswers } from '@/lib/forms/validate'
import type { FormDef } from '@/lib/forms/types'

type Deps = { now: () => number; rateLimit: (key: string) => boolean; sendSubmissionEmail: typeof defaultSend }
const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

type Body = { formId?: unknown; data?: unknown; hp?: unknown; t?: unknown }
async function readBody(req: PayloadRequest): Promise<Body | null> {
  try {
    const raw = await (req as unknown as { json: () => Promise<unknown> }).json()
    return raw && typeof raw === 'object' ? (raw as Body) : null
  } catch { return null }
}

export function createFormSubmitHandler(deps: Deps) {
  return async (req: PayloadRequest): Promise<Response> => {
    if (!deps.rateLimit(`form:${clientIp(req as unknown as Request)}`)) return json({ error: 'Too many submissions. Please wait a few minutes and try again.' }, 429)
    const b = await readBody(req)
    const formId = typeof b?.formId === 'number' ? b.formId : typeof b?.formId === 'string' && /^\d+$/.test(b.formId) ? Number(b.formId) : NaN
    if (!b || !Number.isInteger(formId)) return json({ errors: { _form: 'Something went wrong. Please try again.' } }, 400)
    const form = (await req.payload.findByID({ collection: 'forms', id: formId, depth: 0, overrideAccess: true }).catch((err: unknown) => { req.payload.logger?.error?.({ err, formId }, 'form lookup failed'); return null })) as unknown as FormDef | null
    if (!form) return json({ error: 'Not found' }, 404)
    if (earlySpam({ hp: b.hp, t: b.t, now: deps.now() }) === 'drop') return json({ ok: true })
    const v = validateAnswers(form, b.data)
    if (!v.ok) return json({ errors: v.errors }, 400)
    if (tooManyLinks(v.rows)) return json({ ok: true })
    const doc = await req.payload.create({ collection: 'form-submissions', overrideAccess: true, depth: 0,
      data: { form: formId, submissionData: v.rows, emailStatus: 'pending', emailAttempts: 0 } })
    try { await deps.sendSubmissionEmail(req.payload, doc.id as number) } catch (err) { req.payload.logger?.error?.({ err }, 'form email crashed') }
    return json({ ok: true })
  }
}

export const formSubmitEndpoint: Endpoint = {
  path: '/form-submit',
  method: 'post',
  handler: createFormSubmitHandler({ now: Date.now, rateLimit: defaultRateLimit, sendSubmissionEmail: defaultSend }),
}
