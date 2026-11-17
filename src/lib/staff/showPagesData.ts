import 'server-only'
import type { Payload } from 'payload'
import { loadEditLog } from './getStaffHome'
import { lastEditByTarget } from './recent'
import { buildShowRows, type ShowDoc, type ShowRow } from './showPages'

/** Visible shows, A–Z, with their artwork media (depth 1). */
export async function loadVisibleShows(payload: Payload): Promise<ShowDoc[]> {
  const res = await payload.find({ collection: 'shows', where: { visible: { equals: true } }, sort: 'name', depth: 1, limit: 0, pagination: false, overrideAccess: true })
  return res.docs as unknown as ShowDoc[]
}

export async function getShowPages(payload: Payload, userId: number | string, now = Date.now()): Promise<ShowRow[]> {
  const [shows, extras, log] = await Promise.all([
    loadVisibleShows(payload),
    payload.find({ collection: 'showExtras', depth: 0, limit: 0, pagination: false, overrideAccess: true }),
    loadEditLog(payload, 500),
  ])
  return buildShowRows(shows, extras.docs as never, lastEditByTarget(log, userId), now)
}
