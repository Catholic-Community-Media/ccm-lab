import type { Endpoint, Payload, PayloadRequest } from 'payload'
import { canPledge, canRunDrive } from '@/access/roles'
import { cookieSecure } from '@/lib/cookieSecure'
import { earlySpam } from '@/lib/forms/spam'
import { clearRateLimit, clientIp, rateLimit as defaultRateLimit, verifyPassword } from '@/lib/site/secure'
import { driveActionPatch, liveActionPatch, matchActionPatch, newDriveData, type DriveAction, type LiveAction, type MatchAction } from '@/lib/pledge/actions'
import { toDrive, toMatch } from '@/lib/pledge/normalize'
import { volunteerDrive } from '@/lib/pledge/state'
import { BAD_PASSCODE, NO_DRIVE, type Drive, type Match, type Shoutout, type Span } from '@/lib/pledge/types'
import { validateShoutout } from '@/lib/pledge/validate'
import { readVolunteerCookie, VOLUNTEER_COOKIE, VOLUNTEER_MAX_AGE, volunteerCookie } from '@/lib/pledge/volunteer'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200, headers: Record<string, string> = noStore) => Response.json(body, { status, headers })
async function readJson(req: PayloadRequest): Promise<Record<string, unknown> | null> {
  try { const b = await (req as unknown as { json: () => Promise<unknown> }).json(); return b && typeof b === 'object' ? (b as Record<string, unknown>) : null } catch { return null }
}
const who = (u: unknown) => ((u as { name?: string; email?: string } | null)?.name || (u as { email?: string } | null)?.email || 'Staff')
const cookieOf = (req: PayloadRequest, name: string) => req.headers.get('cookie')?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1)

type Loaded = { drives: Drive[]; drive: Drive | null; matches: Match[]; shoutouts: Shoutout[]; slots: Span[] }
type ActionDeps = { now: () => number; load: (payload: Payload, now: number, driveId?: number) => Promise<Loaded> }
const LIVE_KINDS = ['goLive', 'extend', 'until', 'end', 'auto']
const MATCH_KINDS = ['start', 'extend', 'until', 'end', 'auto']

/** Staff override buttons: live segment, drive, match. One handler per kind; access = pledge staff. */
export function createActionHandler(kind: 'live' | 'drive' | 'match', deps: ActionDeps) {
  return async (req: PayloadRequest): Promise<Response> => {
    if (!req.user) return json({ error: 'Sign in' }, 401)
    // Matches: anyone with pledge access. Live segment and drive: admins and editors only.
    if (!(kind === 'match' ? canPledge : canRunDrive)(req.user as never)) return json({ error: 'Forbidden' }, 403)
    const b = (await readJson(req)) ?? {}
    const now = deps.now()
    const a = b.action as Record<string, unknown> | string | undefined
    if (kind === 'drive') {
      if (a !== 'start' && a !== 'end' && a !== 'auto') return json({ error: 'Unknown action.' }, 400)
      const { drives } = await deps.load(req.payload, now)
      const d = drives.find((x) => x.id === Number(b.driveId))
      if (!d) return json({ error: 'Drive not found.' }, 404)
      const r = driveActionPatch(d, a as DriveAction, now, who(req.user))
      if (!r.ok) return json({ error: r.error }, 400)
      await req.payload.update({ collection: 'pledgeDrives', id: d.id, data: r.patch, req, depth: 0 })
      return json({ ok: true })
    }
    if (!a || typeof a !== 'object' || !(kind === 'live' ? LIVE_KINDS : MATCH_KINDS).includes(String(a.kind))) return json({ error: 'Unknown action.' }, 400)
    if (kind === 'live') {
      const { drives, slots } = await deps.load(req.payload, now)
      const d = drives.find((x) => x.id === Number(b.driveId))
      if (!d) return json({ error: 'Drive not found.' }, 404)
      const r = liveActionPatch(d, slots, a as unknown as LiveAction, now, who(req.user))
      if (!r.ok) return json({ error: r.error }, 400)
      await req.payload.update({ collection: 'pledgeDrives', id: d.id, data: r.patch, req, depth: 0 })
      return json({ ok: true })
    }
    const raw = await req.payload.findByID({ collection: 'pledgeMatches', id: Number(b.matchId), depth: 0, overrideAccess: true, disableErrors: true })
    if (!raw) return json({ error: 'Match not found.' }, 404)
    const r = matchActionPatch(toMatch(raw as never), a as unknown as MatchAction, now, who(req.user))
    if (!r.ok) return json({ error: r.error }, 400)
    await req.payload.update({ collection: 'pledgeMatches', id: Number(b.matchId), data: r.patch, req, depth: 0 })
    return json({ ok: true })
  }
}

type VolDeps = { now: () => number; secret: string; rateLimit: (key: string, now?: number, max?: number) => boolean
  findVolunteerDrive: (payload: Payload, now: number) => Promise<{ drive: Drive; hash: string } | null>; verify: (pw: string, hash: string) => Promise<boolean> }

export function createUnlockHandler(deps: VolDeps) {
  return async (req: PayloadRequest): Promise<Response> => {
    const key = `pledge-unlock:${clientIp(req as unknown as Request)}`
    if (!deps.rateLimit(key)) return json({ error: 'Too many tries. Please wait a few minutes and try again.' }, 429)
    const found = await deps.findVolunteerDrive(req.payload, deps.now())
    if (!found || !found.hash) return json({ error: NO_DRIVE }, 404)
    const b = (await readJson(req)) ?? {}
    const pw = typeof b.passcode === 'string' ? b.passcode.trim() : ''
    if (!pw || !(await deps.verify(pw, found.hash))) return json({ error: BAD_PASSCODE }, 401)
    clearRateLimit(key)
    const cookie = `${VOLUNTEER_COOKIE}=${volunteerCookie(found.drive.id, found.hash, deps.secret)}; Path=/; Max-Age=${VOLUNTEER_MAX_AGE}; HttpOnly; SameSite=Lax${cookieSecure() ? '; Secure' : ''}`
    return json({ ok: true, clubs: found.drive.clubs.map((c) => c.name) }, 200, { ...noStore, 'Set-Cookie': cookie })
  }
}

export function createVolunteerShoutoutHandler(deps: VolDeps) {
  return async (req: PayloadRequest): Promise<Response> => {
    if (!deps.rateLimit(`pledge-sh:${clientIp(req as unknown as Request)}`, deps.now(), 60)) return json({ error: 'Please try again in a few minutes.' }, 429)
    const found = await deps.findVolunteerDrive(req.payload, deps.now())
    if (!found) return json({ error: NO_DRIVE }, 404)
    if (!readVolunteerCookie(cookieOf(req, VOLUNTEER_COOKIE), found.drive.id, found.hash, deps.secret)) return json({ error: 'Enter the passcode again.' }, 401)
    const b = await readJson(req)
    if (!b) return json({ errors: { _form: 'Something went wrong. Please try again.' } }, 400)
    if (earlySpam({ hp: b.hp, t: b.t, now: deps.now() }) === 'drop') return json({ ok: true })
    const v = validateShoutout(b.data, found.drive.clubs.map((c) => c.name))
    if (!v.ok) return json({ errors: v.errors }, 400)
    await req.payload.create({ collection: 'pledgeShoutouts', overrideAccess: true, depth: 0, data: { ...v.data, drive: found.drive.id, status: 'new' } })
    return json({ ok: true })
  }
}

const load = async (payload: Payload, now: number, driveId?: number) => (await import('@/lib/pledge/queries')).loadPledge(payload, now, driveId)
const findVolunteerDrive = async (payload: Payload, now: number) => {
  const { docs } = await payload.find({ collection: 'pledgeDrives', depth: 0, limit: 200, pagination: false, overrideAccess: true, showHiddenFields: true })
  const d = volunteerDrive(docs.map((x) => toDrive(x as never)), now)
  const hash = d ? ((docs.find((x) => Number(x.id) === d.id) as { passcodeHash?: string } | undefined)?.passcodeHash ?? '') : ''
  return d ? { drive: d, hash } : null
}
const volDeps: VolDeps = { now: Date.now, secret: process.env.PAYLOAD_SECRET ?? '', rateLimit: defaultRateLimit, findVolunteerDrive, verify: verifyPassword }

export const pledgePublicEndpoint: Endpoint = { path: '/pledge', method: 'get', handler: async () => {
  const { getPledgePublic } = await import('@/lib/pledge/queries')
  return json(await getPledgePublic(), 200, { 'Cache-Control': 'public, max-age=10, s-maxage=15' })
} }
export const pledgeLiveEndpoint: Endpoint = { path: '/pledge/live', method: 'post', handler: createActionHandler('live', { now: Date.now, load }) }
export const pledgeDriveEndpoint: Endpoint = { path: '/pledge/drive', method: 'post', handler: createActionHandler('drive', { now: Date.now, load }) }
export const pledgeMatchEndpoint: Endpoint = { path: '/pledge/match', method: 'post', handler: createActionHandler('match', { now: Date.now, load }) }
export const pledgeNewDriveEndpoint: Endpoint = { path: '/pledge/new-drive', method: 'post', handler: async (req) => {
  if (!req.user) return json({ error: 'Sign in' }, 401)
  if (!canRunDrive(req.user as never)) return json({ error: 'Forbidden' }, 403)
  const b = (await readJson(req)) ?? {}
  const name = typeof b.name === 'string' ? b.name.trim() : ''
  const ymd = /^\d{4}-\d{2}-\d{2}$/
  if (!name || !ymd.test(String(b.startDate)) || !ymd.test(String(b.endDate))) return json({ error: 'Give the drive a name, a start date and an end date.' }, 400)
  const { docs } = await req.payload.find({ collection: 'pledgeDrives', depth: 0, limit: 1, sort: '-startDate', overrideAccess: true })
  try {
    const doc = await req.payload.create({ collection: 'pledgeDrives', req, depth: 0, data: newDriveData(docs[0] ? toDrive(docs[0] as never) : null, { name, startDate: String(b.startDate), endDate: String(b.endDate) }) as never })
    return json({ ok: true, id: doc.id })
  } catch (e) {
    const err = e as Error & { data?: { errors?: { message?: string }[] } }
    return json({ error: err.data?.errors?.[0]?.message || err.message || 'Couldn’t create the drive.' }, 400)
  }
} }
export const pledgeUnlockEndpoint: Endpoint = { path: '/pledge/volunteer/unlock', method: 'post', handler: createUnlockHandler(volDeps) }
export const pledgeVolunteerShoutoutEndpoint: Endpoint = { path: '/pledge/volunteer/shoutout', method: 'post', handler: createVolunteerShoutoutHandler(volDeps) }
