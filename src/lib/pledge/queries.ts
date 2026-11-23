import 'server-only'
import type { Payload } from 'payload'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { addDays, chicagoParts, chicagoWallToUtc } from '@/lib/schedule/chicago'
import { getSchedule } from '@/lib/schedule/queries'
import { getSiteChrome } from '@/lib/siteChrome'
import { toDrive, toMatch, toShoutout } from './normalize'
import { toPublic } from './publicView'
import { isStale, pickActiveDrive } from './state'
import { PLEDGE_TAG, type Drive, type Match, type PledgePublic, type Shoutout, type Span } from './types'

/** Schedule slots flagged pledgeSegment from today through 8 days out (Baton Rouge timeline; the block airs on both). */
export async function pledgeSlots(now: number): Promise<Span[]> {
  const t = chicagoParts(now).ymd
  try {
    const segs = await getSchedule('br', chicagoWallToUtc(t, 0), chicagoWallToUtc(addDays(t, 8), 0))
    return segs.filter((s) => s.pledgeSegment).map((s) => ({ start: s.start, end: s.end }))
  } catch { return [] } // the schedule never takes the pledge page down
}

export async function loadPledge(payload: Payload, now: number, driveId?: number) {
  const [{ docs }, slots] = await Promise.all([
    payload.find({ collection: 'pledgeDrives', depth: 0, limit: 200, pagination: false, sort: '-startDate', overrideAccess: true }),
    pledgeSlots(now),
  ])
  const drives = docs.map((d) => toDrive(d as never))
  const drive = (driveId ? drives.find((d) => d.id === driveId) : null) ?? pickActiveDrive(drives, slots, now)
  if (!drive) return { drives, drive: null, matches: [] as Match[], shoutouts: [] as Shoutout[], slots }
  const [m, s] = await Promise.all([
    payload.find({ collection: 'pledgeMatches', depth: 0, limit: 500, pagination: false, sort: 'start', overrideAccess: true, where: { drive: { equals: drive.id } } }),
    payload.find({ collection: 'pledgeShoutouts', depth: 0, limit: 300, pagination: false, sort: '-createdAt', overrideAccess: true, where: { drive: { equals: drive.id } } }),
  ])
  return { drives, drive, matches: m.docs.map((x) => toMatch(x as never)), shoutouts: s.docs.map((x) => toShoutout(x as never)), slots }
}

export const getPledgePublic = unstable_cache(
  async (): Promise<PledgePublic> => {
    const payload = await getPayload({ config })
    const now = Date.now()
    const [{ drive, matches, shoutouts, slots }, chrome] = await Promise.all([loadPledge(payload, now), getSiteChrome()])
    return toPublic({ drive, matches, shoutouts, slots, now, fallbackPhone: chrome.contact.phone ?? null })
  },
  ['pledge-public-v1'],
  { tags: [PLEDGE_TAG], revalidate: 15 },
)

/** Cron: put every override stamped before today back on Auto (pledgeState already ignores them; this keeps the dashboard honest). */
export async function resetStaleOverrides(payload: Payload, now: number): Promise<{ reset: number }> {
  let reset = 0
  const stamp = { at: new Date(now).toISOString(), by: 'Nightly reset' }
  const drives = await payload.find({ collection: 'pledgeDrives', depth: 0, limit: 200, pagination: false, overrideAccess: true,
    where: { or: [{ liveOverride: { not_equals: 'auto' } }, { driveOverride: { not_equals: 'auto' } }] } })
  for (const raw of drives.docs) {
    const d = toDrive(raw as never)
    const data: Record<string, unknown> = {}
    if (d.liveOverride !== 'auto' && isStale(d.liveOverrideAt, now)) Object.assign(data, { liveOverride: 'auto', liveUntil: null, liveOverrideAt: stamp.at, liveOverrideBy: stamp.by })
    if (d.driveOverride !== 'auto' && isStale(d.driveOverrideAt, now)) Object.assign(data, { driveOverride: 'auto', driveOverrideAt: stamp.at, driveOverrideBy: stamp.by })
    if (Object.keys(data).length) { await payload.update({ collection: 'pledgeDrives', id: d.id, data, overrideAccess: true, depth: 0 }); reset++ }
  }
  const matches = await payload.find({ collection: 'pledgeMatches', depth: 0, limit: 500, pagination: false, overrideAccess: true, where: { override: { not_equals: 'auto' } } })
  for (const raw of matches.docs) {
    const m = toMatch(raw as never)
    if (isStale(m.overrideAt, now)) { await payload.update({ collection: 'pledgeMatches', id: m.id, data: { override: 'auto', overrideUntil: null, overrideAt: stamp.at, overrideBy: stamp.by }, overrideAccess: true, depth: 0 }); reset++ }
  }
  return { reset }
}
