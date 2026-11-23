// Lab test drive for Plan 15 e2e and the walkthrough. PLEDGE_TEST_STATE=live|offAir|ended|delete (default live).
import { getPayload } from 'payload'
import config from '@payload-config'
import { addDays, chicagoParts, chicagoWallToUtc } from '@/lib/schedule/chicago'
import { ymdToStored } from '@/lib/pledge/normalize'

const NAME = 'Lab test drive'
const state = process.env.PLEDGE_TEST_STATE ?? 'live'
const payload = await getPayload({ config })
const now = Date.now(), t = chicagoParts(now).ymd, iso = new Date(now).toISOString()
const found = await payload.find({ collection: 'pledgeDrives', where: { name: { equals: NAME } }, limit: 1, overrideAccess: true, depth: 0 })
const existing = found.docs[0]
if (state === 'delete') {
  if (existing) {
    await payload.delete({ collection: 'pledgeShoutouts', where: { drive: { equals: existing.id } }, overrideAccess: true })
    await payload.delete({ collection: 'pledgeMatches', where: { drive: { equals: existing.id } }, overrideAccess: true })
    await payload.delete({ collection: 'pledgeDrives', id: existing.id, overrideAccess: true })
  }
  process.exit(0)
}
const base = {
  name: NAME, startDate: ymdToStored(addDays(t, -1)), endDate: ymdToStored(state === 'ended' ? addDays(t, -1) : addDays(t, 2)),
  goal: 25000, total: 14250, giftCount: 88, zeffyUrl: 'https://www.zeffy.com/en-US/donation-form/test-form',
  clubs: [{ name: 'Coffee Club', zeffyUrl: 'https://www.zeffy.com/en-US/donation-form/test-form', newMembers: 12 }, { name: 'St. Carlo Acutis Club', newMembers: 3 }, { name: 'Blessed Fulton Sheen Circle', newMembers: 5 }],
  liveBlock: { start: '07:00', end: '10:00' }, volunteerPasscode: 'lab-pledge-test', thankYou: state === 'ended' ? 'on' : 'auto',
  driveOverride: 'auto', liveOverride: state === 'live' ? 'live' : state === 'offAir' ? 'off' : 'auto',
  liveUntil: state === 'offAir' ? new Date(chicagoWallToUtc(addDays(t, 1), 0)).toISOString() : null, liveOverrideAt: iso, liveOverrideBy: 'Lab seed',
}
// Re-seeding an existing drive only changes dates and state: clubs, Zeffy links and numbers staff entered are kept.
const { clubs: _c, zeffyUrl: _z, total: _t, giftCount: _g, goal: _o, ...stateOnly } = base
const drive = existing
  ? await payload.update({ collection: 'pledgeDrives', id: existing.id, data: stateOnly as never, overrideAccess: true, depth: 0 })
  : await payload.create({ collection: 'pledgeDrives', data: base as never, overrideAccess: true, depth: 0 })
if (!existing) {
  await payload.create({ collection: 'pledgeMatches', overrideAccess: true, data: { drive: drive.id, sponsor: 'Knights of Columbus', amount: 5000, start: iso, end: new Date(now + 2 * 3600_000).toISOString() } as never })
}
// Shout-outs created without a signed-in user arrive as New (the hook), so approve each one after creating it.
for (const s of [{ firstName: 'Maria', place: 'St. Mary, New Roads', tier: '365', club: 'Coffee Club', anonymous: false }, { firstName: 'SecretName', place: 'Baton Rouge', tier: '1000', anonymous: true }]) {
  const have = await payload.find({ collection: 'pledgeShoutouts', where: { and: [{ drive: { equals: drive.id } }, { firstName: { equals: s.firstName } }] }, limit: 1, overrideAccess: true, depth: 0 })
  const doc = have.docs[0] ?? await payload.create({ collection: 'pledgeShoutouts', overrideAccess: true, depth: 0, data: { ...s, drive: drive.id } as never })
  if (doc.status !== 'approved') await payload.update({ collection: 'pledgeShoutouts', id: doc.id, overrideAccess: true, depth: 0, data: { status: 'approved' } })
}
console.log(`pledge test drive ${drive.id}: ${state}`)
process.exit(0)
