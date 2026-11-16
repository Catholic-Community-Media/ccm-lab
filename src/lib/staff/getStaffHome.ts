import 'server-only'
import type { Payload } from 'payload'
import { hasRole } from '@/access/roles'
import type { EditLogRow } from '@/lib/editLog/record'
import { chicagoParts } from '@/lib/schedule/chicago'
import { buildNeedsAttention, changesThisWeek, type AttentionRow, type EwtnStatus, type OneOff } from './attention'
import { pageStatuses, type PageStatus } from './pageStatus'
import { buildRecentlyEdited, type RecentRow } from './recent'
import { firstNameOf } from './time'
import { homeTiles, type HomeTiles } from './tools'

const all = { overrideAccess: true, depth: 0, limit: 0, pagination: false as const }

export type StaffUser = { id: number | string; role?: string | null; name?: string | null; email?: string | null }

export async function loadPageStatuses(payload: Payload): Promise<PageStatus[]> {
  const [latest, live] = await Promise.all([
    payload.find({ collection: 'pages', draft: true, select: { name: true, url: true, state: true, _status: true, updatedAt: true }, ...all }),
    payload.find({ collection: 'pages', draft: false, select: { _status: true }, ...all }),
  ])
  return pageStatuses(latest.docs as never, live.docs as never)
}

/** Newest first; only the columns the screens read, and just each user's name/email (depth 1 populates the user). */
export async function loadEditLog(payload: Payload, limit: number): Promise<EditLogRow[]> {
  const res = await payload.find({
    collection: 'editLog', sort: '-updatedAt', limit, depth: 1, pagination: false, overrideAccess: true,
    select: { target: true, targetId: true, user: true, label: true, action: true, updatedAt: true },
    populate: { users: { name: true, email: true } },
  })
  return res.docs as unknown as EditLogRow[]
}

export async function loadAnnouncementOn(payload: Payload): Promise<boolean> {
  const g = (await payload.findGlobal({ slug: 'footerTop', depth: 0, overrideAccess: true })) as { layout?: { content?: unknown[] } | null }
  return Array.isArray(g?.layout?.content) && g.layout.content.length > 0
}

export type StaffHome = { firstName: string; tiles: HomeTiles; attention: AttentionRow[] | null; recent: RecentRow[] | null }

/** Everything Home shows, from parallel queries. Needs attention and Recently edited are for editors and admins only. */
export async function getStaffHome(payload: Payload, user: StaffUser, now = Date.now()): Promise<StaffHome> {
  const firstName = firstNameOf(user)
  if (!hasRole(user, 'admin', 'editor')) return { firstName, tiles: homeTiles(user.role, { announcementOn: false, changesThisWeek: 0 }), attention: null, recent: null }
  const today = chicagoParts(now).ymd
  const since = `${today}T00:00:00.000Z`
  const [pages, overrides, ewtn, announcementOn, log] = await Promise.all([
    loadPageStatuses(payload),
    payload.find({ collection: 'scheduleOverrides', where: { or: [{ date: { greater_than_equal: since } }, { endDate: { greater_than_equal: since } }] }, sort: 'date', limit: 200, depth: 0, overrideAccess: true }),
    payload.findGlobal({ slug: 'ewtnSchedule', depth: 0, overrideAccess: true, select: { importedAt: true, lastAttemptAt: true, lastError: true } }),
    loadAnnouncementOn(payload),
    loadEditLog(payload, 200),
  ])
  const oneOffs = overrides.docs as unknown as OneOff[]
  return {
    firstName,
    tiles: homeTiles(user.role, { announcementOn, changesThisWeek: changesThisWeek(oneOffs, today) }),
    attention: buildNeedsAttention({ pages, oneOffs, ewtn: ewtn as EwtnStatus, today, now }),
    recent: buildRecentlyEdited(log, user.id, now),
  }
}
