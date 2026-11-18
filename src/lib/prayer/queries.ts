import type { Payload } from 'payload'
import { unstable_cache } from 'next/cache'
import { displayName } from './displayName'
import { PRAYER_RECENT_TAG, RECENT_DAYS, RECENT_MAX, type Intention } from './types'

export async function listIntentions(payload: Payload, r: { from: number; to: number }): Promise<Intention[]> {
  const { docs } = await payload.find({ collection: 'intentions', overrideAccess: true, depth: 0, limit: 1000, sort: '-createdAt',
    where: { and: [{ createdAt: { greater_than_equal: new Date(r.from).toISOString() } }, { createdAt: { less_than_equal: new Date(r.to).toISOString() } }] } })
  return docs as unknown as Intention[]
}

/** Public list: names only (spec §4). */
export function recentNames(rows: Intention[], now: number): { name: string; at: string }[] {
  const since = now - RECENT_DAYS * 86_400_000
  return rows.filter((i) => i.status === 'approved' && Date.parse(i.createdAt) >= since)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, RECENT_MAX)
    .map((i) => ({ name: displayName(i), at: i.createdAt }))
}

export const getRecentNames = unstable_cache(async () => {
  const { getPayload } = await import('payload')
  const config = (await import('@payload-config')).default
  const payload = await getPayload({ config })
  const now = Date.now()
  const { docs } = await payload.find({ collection: 'intentions', overrideAccess: true, depth: 0, limit: RECENT_MAX, sort: '-createdAt',
    select: { firstName: true, lastName: true, display: true, status: true, createdAt: true } as never,
    where: { and: [{ status: { equals: 'approved' } }, { createdAt: { greater_than_equal: new Date(now - RECENT_DAYS * 86_400_000).toISOString() } }] } })
  return recentNames(docs as unknown as Intention[], now)
}, ['prayer-recent-v1'], { tags: [PRAYER_RECENT_TAG], revalidate: 60 })
