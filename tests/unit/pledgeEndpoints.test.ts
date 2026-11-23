import { describe, expect, it, vi } from 'vitest'
import { createActionHandler, createVolunteerShoutoutHandler, createUnlockHandler } from '@/endpoints/pledge'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'
import { drive } from '../fixtures/pledge'

const NOW = chicagoWallToUtc('2027-10-05', 9 * 60 + 52)
const req = (body: unknown, o: { user?: unknown; cookie?: string } = {}) => {
  const update = vi.fn(async () => ({}))
  const create = vi.fn(async () => ({ id: 7 }))
  return {
    update, create,
    r: { user: o.user ?? null, headers: new Headers({ cookie: o.cookie ?? '', 'x-real-ip': '1.2.3.4' }), json: async () => body,
      payload: { update, create, findByID: async () => ({ id: 1 }), logger: { error: () => {} } } } as never,
  }
}
const deps = { now: () => NOW, load: async () => ({ drives: [drive()], drive: drive(), matches: [], shoutouts: [], slots: [] }) }

describe('POST /pledge/live', () => {
  const h = createActionHandler('live', deps)
  it('401 signed out, 403 without pledge access, 403 for checkbox-only pledge access (admins and editors run the drive)', async () => {
    expect((await h(req({ driveId: 1, action: { kind: 'goLive' } }).r)).status).toBe(401)
    expect((await h(req({ driveId: 1, action: { kind: 'goLive' } }, { user: { role: 'volunteer' } }).r)).status).toBe(403)
    expect((await h(req({ driveId: 1, action: { kind: 'goLive' } }, { user: { role: 'volunteer', pledgeAccess: true } }).r)).status).toBe(403)
    expect((await createActionHandler('drive', deps)(req({ driveId: 1, action: 'end' }, { user: { role: 'volunteer', pledgeAccess: true } }).r)).status).toBe(403)
  })
  it('checkbox-only pledge access can still run a match', async () => {
    const m = createActionHandler('match', deps)
    const { r, update } = req({ matchId: 1, action: { kind: 'auto' } }, { user: { role: 'volunteer', pledgeAccess: true } })
    ;(r as unknown as { payload: { findByID: () => Promise<unknown> } }).payload.findByID = async () => ({ id: 1, drive: 1, sponsor: 'KC', amount: 5000, start: '2027-10-05T13:00:00.000Z', end: '2027-10-05T14:00:00.000Z', override: 'on' })
    expect((await m(r)).status).toBe(200)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ collection: 'pledgeMatches', data: expect.objectContaining({ override: 'auto' }) }))
  })
  it('Extend +30 saves liveUntil and who', async () => {
    const { r, update } = req({ driveId: 1, action: { kind: 'extend', minutes: 30 } }, { user: { id: 3, role: 'editor', name: 'Christopher' } })
    expect((await h(r)).status).toBe(200)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ collection: 'pledgeDrives', id: 1,
      data: expect.objectContaining({ liveOverride: 'live', liveUntil: new Date(chicagoWallToUtc('2027-10-05', 10 * 60 + 30)).toISOString(), liveOverrideBy: 'Christopher' }) }))
  })
  it('400 on an unknown action', async () => {
    expect((await h(req({ driveId: 1, action: { kind: 'explode' } }, { user: { role: 'editor' } }).r)).status).toBe(400)
  })
})

describe('volunteer endpoints', () => {
  const hash = 'scrypt$' + '0'.repeat(32) + '$' + '0'.repeat(128)
  const vdeps = { now: () => NOW, secret: 's', rateLimit: () => true, findVolunteerDrive: async () => ({ drive: drive({ clubs: [{ name: 'Coffee Club', zeffyUrl: null, newMembers: 0 }] }), hash }), verify: async (pw: string) => pw === 'jubilee' }
  it('unlock: wrong passcode 401 with the copy; right one sets the cookie', async () => {
    const u = createUnlockHandler(vdeps)
    const bad = await u(req({ passcode: 'nope' }).r)
    expect(bad.status).toBe(401)
    expect(await bad.json()).toEqual({ error: 'That passcode isn’t right.' })
    const ok = await u(req({ passcode: 'jubilee' }).r)
    expect(ok.headers.get('set-cookie')).toMatch(/^ccm_pledge=1\.[0-9a-f]{64}; Path=\/; Max-Age=43200; HttpOnly; SameSite=Lax/)
  })
  it('shout-out: needs the cookie; spam answers ok and stores nothing; valid one is stored as new', async () => {
    const h = createVolunteerShoutoutHandler(vdeps)
    expect((await h(req({ hp: '', t: NOW - 10_000, data: { firstName: 'Maria', tier: '100' } }).r)).status).toBe(401)
    const { volunteerCookie } = await import('@/lib/pledge/volunteer')
    const cookie = `ccm_pledge=${volunteerCookie(1, hash, 's')}`
    const spam = req({ hp: 'x', t: NOW - 10_000, data: {} }, { cookie })
    expect(await (await h(spam.r)).json()).toEqual({ ok: true })
    expect(spam.create).not.toHaveBeenCalled()
    const good = req({ hp: '', t: NOW - 10_000, data: { firstName: 'Maria', place: 'New Roads', tier: '365', club: 'Coffee Club', anonymous: true } }, { cookie })
    expect((await h(good.r)).status).toBe(200)
    expect(good.create).toHaveBeenCalledWith(expect.objectContaining({ collection: 'pledgeShoutouts', overrideAccess: true,
      data: expect.objectContaining({ drive: 1, firstName: 'Maria', anonymous: true, status: 'new' }) }))
    const bad = req({ hp: '', t: NOW - 10_000, data: { firstName: '' } }, { cookie })
    expect((await h(bad.r)).status).toBe(400)
  })
  it('no drive → 404 with the copy', async () => {
    const h = createUnlockHandler({ ...vdeps, findVolunteerDrive: async () => null })
    expect(await (await h(req({ passcode: 'x' }).r)).json()).toEqual({ error: 'No pledge drive is running right now.' })
  })
})
