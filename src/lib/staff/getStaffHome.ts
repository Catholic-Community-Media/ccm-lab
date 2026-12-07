import 'server-only'
import type { Payload } from 'payload'
import { hasRole } from '@/access/roles'
import { EVENT_STAFF } from '@/lib/events/types'
import type { EditLogRow } from '@/lib/editLog/record'
import { chicagoParts } from '@/lib/schedule/chicago'
import { buildNeedsAttention, changesThisWeek, type AttentionRow, type EwtnStatus, type FormAttention, type NewShow, type OffAirAttention, type OffAirShowRow, type OneOff, type PrayerAttention, type EventAttention, type NewsAttention } from './attention'
import { pageStatuses, type PageStatus } from './pageStatus'
import { buildRecentlyEdited, type RecentRow } from './recent'
import type { PrayerSettings } from '@/lib/prayer/types'
import { firstNameOf } from './time'
import { canUse, homeTiles, type HomeTiles } from './tools'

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
  const g = (await payload.findGlobal({ slug: 'announcement', depth: 0, overrideAccess: true })) as { enabled?: boolean | null }
  return g?.enabled === true
}

/** Drafts made by contributors (not public submissions), for event staff to review. */
async function countContributedEvents(payload: Payload): Promise<number> {
  const users = await payload.find({ collection: 'users', where: { role: { equals: 'contributor' } }, limit: 200, depth: 0, overrideAccess: true, select: { id: true } as never })
  const ids = (users.docs as unknown as { id: number }[]).map((u) => u.id)
  if (!ids.length) return 0
  return (await payload.count({ collection: 'events', overrideAccess: true, where: { and: [{ status: { equals: 'draft' } }, { source: { equals: 'staff' } }, { createdBy: { in: ids } }] } })).totalDocs
}

/** Shows the EWTN sync hid in the last 30 days (still hidden) or brought back in the last week. */
async function loadOffAir(payload: Payload, heldBack: number, now: number): Promise<OffAirAttention> {
  const q = { depth: 0, limit: 20, overrideAccess: true, select: { name: true, offAirSince: true, backOnAirAt: true } as never }
  const [hidden, back] = await Promise.all([
    payload.find({ collection: 'shows', sort: '-offAirSince', ...q, where: { and: [{ visible: { equals: false } }, { offAirSince: { greater_than: new Date(now - 30 * 86_400_000).toISOString() } }] } }),
    payload.find({ collection: 'shows', sort: '-backOnAirAt', ...q, where: { and: [{ visible: { equals: true } }, { backOnAirAt: { greater_than: new Date(now - 7 * 86_400_000).toISOString() } }] } }),
  ])
  const rows = (docs: unknown[], key: 'offAirSince' | 'backOnAirAt'): OffAirShowRow[] =>
    (docs as { id: number; name: string; offAirSince?: string; backOnAirAt?: string }[]).map((d) => ({ id: d.id, name: d.name, at: d[key] ?? '' }))
  return { hidden: rows(hidden.docs, 'offAirSince'), back: rows(back.docs, 'backOnAirAt'), heldBack }
}

export type StaffHome = { firstName: string; tiles: HomeTiles; attention: AttentionRow[] | null; recent: RecentRow[] | null }

/** Everything Home shows, from parallel queries. Needs attention and Recently edited are for editors and admins only. */
export async function getStaffHome(payload: Payload, user: StaffUser, now = Date.now()): Promise<StaffHome> {
  const firstName = firstNameOf(user)
  const flags = { pledgeAccess: (user as { pledgeAccess?: boolean | null }).pledgeAccess }
  if (!hasRole(user, 'admin', 'editor')) return { firstName, tiles: homeTiles(user.role, { announcementOn: false, changesThisWeek: 0 }, flags), attention: null, recent: null }
  const today = chicagoParts(now).ymd
  const since = `${today}T00:00:00.000Z`
  const withForms = canUse(user.role, 'responses')
  const withPrayer = canUse(user.role, 'prayer')
  const withEvents = canUse(user.role, 'eventsCalendar')
  const [pages, overrides, ewtn, announcementOn, log, failedSubs, formDocs, newShowRes, prayerNew, prayerFailed, prayerSettings, eventsSubmitted, eventsNeedDate, eventsContributed, newsReady, newsFeeds] = await Promise.all([
    loadPageStatuses(payload),
    payload.find({ collection: 'scheduleOverrides', where: { or: [{ date: { greater_than_equal: since } }, { endDate: { greater_than_equal: since } }] }, sort: 'date', limit: 200, depth: 0, overrideAccess: true }),
    payload.findGlobal({ slug: 'ewtnSchedule', depth: 0, overrideAccess: true, select: { importedAt: true, lastAttemptAt: true, lastError: true, offAirHeldBack: true } as never }),
    loadAnnouncementOn(payload),
    loadEditLog(payload, 200),
    withForms
      ? payload.find({ collection: 'form-submissions', depth: 1, limit: 6, sort: '-createdAt', overrideAccess: true,
          where: { and: [{ emailStatus: { equals: 'failed' } }, { createdAt: { greater_than: new Date(now - 14 * 86_400_000).toISOString() } }] } })
      : null,
    withForms ? payload.find({ collection: 'forms', depth: 0, limit: 100, overrideAccess: true, select: { title: true, recipients: true } }) : null,
    payload.find({ collection: 'shows', depth: 0, limit: 50, sort: '-createdAt', overrideAccess: true, select: { name: true, producedBy: true, createdAt: true } as never,
      where: { and: [{ visible: { equals: false } }, { offAirSince: { exists: false } }, { createdAt: { greater_than: new Date(now - 30 * 86_400_000).toISOString() } }] } }),
    withPrayer ? payload.count({ collection: 'intentions', where: { and: [{ status: { equals: 'new' } }, { createdAt: { greater_than: new Date(now - 30 * 86_400_000).toISOString() } }] }, overrideAccess: true }) : null,
    withPrayer
      ? payload.count({ collection: 'intentions', overrideAccess: true,
          where: { and: [{ emailStatus: { equals: 'failed' } }, { createdAt: { greater_than: new Date(now - 7 * 86_400_000).toISOString() } }] } })
      : null,
    withPrayer ? payload.findGlobal({ slug: 'prayerSettings', depth: 0, overrideAccess: true }) : null,
    withEvents ? payload.count({ collection: 'events', overrideAccess: true, where: { and: [{ status: { equals: 'draft' } }, { source: { equals: 'submission' } }] } }) : null,
    withEvents ? payload.find({ collection: 'events', depth: 0, limit: 3, overrideAccess: true, select: { title: true } as never, where: { needsDate: { equals: true } } }) : null,
    withEvents && hasRole(user, ...EVENT_STAFF) ? countContributedEvents(payload) : 0,
    payload.count({ collection: 'newsStories', overrideAccess: true, where: { status: { equals: 'ready' } } }),
    hasRole(user, 'admin')
      ? payload.find({ collection: 'newsFeeds', depth: 0, limit: 20, overrideAccess: true, select: { name: true, lastError: true, lastSuccessAt: true }, where: { and: [{ enabled: { equals: true } }, { lastError: { exists: true } }, { lastError: { not_equals: '' } }] } })
      : null,
  ])
  const news: NewsAttention = {
    ready: newsReady.totalDocs,
    failingFeeds: ((newsFeeds?.docs ?? []) as unknown as { id: number; name: string; lastError?: string | null; lastSuccessAt?: string | null }[]).map((f) => ({ id: f.id, name: f.name, error: f.lastError ?? '', lastSuccessAt: f.lastSuccessAt })),
  }
  const events: EventAttention | undefined = eventsSubmitted && eventsNeedDate
    ? { submitted: eventsSubmitted.totalDocs, contributed: eventsContributed, needsDate: (eventsNeedDate.docs as unknown as { id: number; title: string }[]).map((d) => ({ id: d.id, title: d.title })) }
    : undefined
  const prayer: PrayerAttention | undefined = prayerNew && prayerFailed && prayerSettings
    ? { toApprove: prayerNew.totalDocs, failed: prayerFailed.totalDocs, noRecipients: !(prayerSettings as unknown as PrayerSettings).recipients?.length }
    : undefined
  const forms: FormAttention | undefined = failedSubs && formDocs
    ? {
        failed: (failedSubs.docs as unknown as { id: number; form: { id: number; title: string }; createdAt: string }[]).map((d) => ({ id: d.id, formId: d.form.id, formTitle: d.form.title, createdAt: d.createdAt })),
        noRecipients: (formDocs.docs as unknown as { id: number; title: string; recipients?: unknown[] | null }[]).filter((f) => !f.recipients?.length).map((f) => ({ id: f.id, title: f.title })),
      }
    : undefined
  const oneOffs = overrides.docs as unknown as OneOff[]
  const offAir = await loadOffAir(payload, (ewtn as { offAirHeldBack?: number | null }).offAirHeldBack ?? 0, now)
  return {
    firstName,
    tiles: homeTiles(user.role, { announcementOn, changesThisWeek: changesThisWeek(oneOffs, today) }, flags),
    attention: buildNeedsAttention({ pages, oneOffs, ewtn: ewtn as EwtnStatus, forms, prayer, events, news, newShows: newShowRes.docs as unknown as NewShow[], offAir, today, now }),
    recent: buildRecentlyEdited(log, user.id, now),
  }
}
