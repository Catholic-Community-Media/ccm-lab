import type { Endpoint, Payload, PayloadRequest } from 'payload'
import { hasRole } from '@/access/roles'
import { earlySpam } from '@/lib/forms/spam'
import { clientIp, rateLimit as defaultRateLimit } from '@/lib/site/secure'
import { validateIntention } from '@/lib/prayer/validate'
import { resolveRange } from '@/lib/prayer/range'
import { recipientsFor } from '@/lib/prayer/recipients'
import type { PrayerSettings } from '@/lib/prayer/types'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200, headers: Record<string, string> = noStore) => Response.json(body, { status, headers })
async function readJson(req: PayloadRequest): Promise<Record<string, unknown> | null> {
  try { const b = await (req as unknown as { json: () => Promise<unknown> }).json(); return b && typeof b === 'object' ? (b as Record<string, unknown>) : null } catch { return null }
}
const isStaff = (req: PayloadRequest) => hasRole(req.user as { role?: string } | null, 'admin', 'editor')
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Deps = { now: () => number; rateLimit: (key: string) => boolean; send: (payload: Payload, id: number) => Promise<unknown> }
export function createPrayerSubmitHandler(deps: Deps) {
  return async (req: PayloadRequest): Promise<Response> => {
    if (!deps.rateLimit(`prayer:${clientIp(req as unknown as Request)}`)) return json({ error: 'Please try again in a few minutes.' }, 429)
    const b = await readJson(req)
    if (!b) return json({ errors: { _form: 'Something went wrong. Please try again.' } }, 400)
    if (earlySpam({ hp: b.hp, t: b.t, now: deps.now() }) === 'drop') return json({ ok: true })
    const v = validateIntention(b.data)
    if (!v.ok) return json({ errors: v.errors }, 400)
    const doc = await req.payload.create({ collection: 'intentions', overrideAccess: true, depth: 0,
      data: { ...v.data, status: 'new', emailStatus: 'pending', emailAttempts: 0, emailSentTo: [] } })
    try { await deps.send(req.payload, doc.id as number) } catch (err) { req.payload.logger?.error?.({ err }, 'prayer email crashed') }
    return json({ ok: true })
  }
}

export const prayerSubmitEndpoint: Endpoint = {
  path: '/prayer/submit', method: 'post',
  handler: createPrayerSubmitHandler({ now: Date.now, rateLimit: defaultRateLimit,
    send: async (payload, id) => (await import('@/lib/prayer/send')).sendIntentionEmail(payload, id) }),
}

export const prayerRecentEndpoint: Endpoint = {
  path: '/prayer/recent', method: 'get',
  handler: async () => {
    const { getRecentNames } = await import('@/lib/prayer/queries')
    return json({ items: await getRecentNames() }, 200, { 'Cache-Control': 'public, max-age=30, s-maxage=60' })
  },
}

async function rangeFrom(req: PayloadRequest, p: { range?: string | null; from?: string | null; to?: string | null }) {
  const s = (await req.payload.findGlobal({ slug: 'prayerSettings', overrideAccess: true, depth: 0 })) as PrayerSettings
  return { s, r: resolveRange(p, s, Date.now()) }
}

export const prayerXlsxEndpoint: Endpoint = {
  path: '/prayer/xlsx', method: 'get',
  handler: async (req) => {
    if (!req.user) return json({ error: 'Sign in' }, 401)
    if (!isStaff(req)) return json({ error: 'Forbidden' }, 403)
    const u = new URL(req.url ?? '', 'http://localhost')
    const { r } = await rangeFrom(req, { range: u.searchParams.get('range'), from: u.searchParams.get('from'), to: u.searchParams.get('to') })
    const { listIntentions } = await import('@/lib/prayer/queries')
    const { intentionsToXlsx } = await import('@/lib/prayer/xlsx')
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date())
    return new Response(new Uint8Array(await intentionsToXlsx(await listIntentions(req.payload, r))), { headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="prayer-intentions-${day}.xlsx"`, ...noStore } })
  },
}

export const prayerEmailListEndpoint: Endpoint = {
  path: '/prayer/email-list', method: 'post',
  handler: async (req) => {
    if (!req.user) return json({ error: 'Sign in' }, 401)
    if (!isStaff(req)) return json({ error: 'Forbidden' }, 403)
    const b = (await readJson(req)) ?? {}
    const str = (k: string) => (typeof b[k] === 'string' ? (b[k] as string) : null)
    const { s, r } = await rangeFrom(req, { range: str('range'), from: str('from'), to: str('to') })
    if (s.pauseAll) return json({ error: 'Prayer emails are paused (Prayer settings).' }, 409)
    const address = str('address')?.trim().toLowerCase() || null
    if (address && !EMAIL.test(address)) return json({ error: 'That email address doesn’t look right.' }, 400)
    const to = address ? [address] : recipientsFor(s, 'daily').map((x) => x.email)
    if (!to.length) return json({ error: 'Nobody is set to get the daily list. Add recipients in Prayer settings, or type an address.' }, 400)
    const { listIntentions } = await import('@/lib/prayer/queries')
    const rows = await listIntentions(req.payload, r)
    if (!rows.length) return json({ error: 'There are no intentions in this range.' }, 400)
    const { sendDigest } = await import('@/lib/prayer/send')
    const { digestTitle } = await import('@/lib/prayer/email')
    const res = await sendDigest(req.payload, { rows, title: r.range === 'since' ? digestTitle(r.to) : r.label, to })
    if (res === 'paused') return json({ error: 'Prayer emails are paused (Prayer settings).' }, 409)
    if (res === 'notConfigured') return json({ error: 'Email isn’t set up on this server.' }, 503)
    if (res.sent === 0) return json({ error: 'The list couldn’t be sent. Check the email settings and try again.', failed: res.failed }, 502)
    return json({ ok: true, sent: res.sent, failed: res.failed })
  },
}
