import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload, type Payload, type Where } from 'payload'
import config from '@payload-config'
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import { addDays, chicagoParts, chicagoWallToUtc } from '@/lib/schedule/chicago'
import { expand } from './recur'
import { eventHref, toPublicEvent, type PublicEvent } from './publicEvent'
import { pickUpcoming } from './upcoming'
import { EVENTS_TAG, KINDS, MAX_RANGE_DAYS, type EventDoc, type Kind, type Occurrence, type Repeat } from './types'

const DAY = 86_400_000
const YMD = /^\d{4}-\d{2}-\d{2}$/
const instant = (v: string | null | undefined) => (!v ? NaN : YMD.test(v) ? chicagoWallToUtc(v, 0) : Date.parse(v))
const kindOf = (v: string | null | undefined): Kind | null => (KINDS.some((k) => k.value === v) ? (v as Kind) : null)

export function parseRange(p: { from?: string | null; to?: string | null; kind?: string | null }) {
  const from = instant(p.from), to = instant(p.to)
  if (!Number.isFinite(from) || !Number.isFinite(to)) return { error: 'Give from and to dates.' }
  if (to <= from) return { error: 'from must be before to.' }
  if (to - from > MAX_RANGE_DAYS * DAY + 2 * 3_600_000) return { error: `Ask for ${MAX_RANGE_DAYS} days or fewer.` }
  return { from, to, kind: kindOf(p.kind) }
}

export type CalendarItem = { id: number; occurrenceDate: string; title: string; kind: Kind; start: string; end: string; allDay: boolean; href: string; location: string; city: string; status: 'draft' | 'published'; repeat: Repeat; source?: string | null; createdBy: number | null; updatedAt: string; editable?: boolean }

/** Events that can have an occurrence in [from, to): singles overlapping it, series starting before `to` and running until at least `from`. */
const overlapWhere = (from: number, to: number): Where => {
  const fromIso = new Date(from - 31 * DAY).toISOString() // multi-day singles start before the window
  return { and: [{ start: { less_than: new Date(to).toISOString() } }, { or: [
    { and: [{ repeat: { equals: 'none' } }, { end: { greater_than_equal: fromIso } }] },
    { and: [{ repeat: { not_equals: 'none' } }, { repeatUntil: { greater_than_equal: new Date(from - DAY).toISOString() } }] },
  ] }] }
}
const items = (docs: EventDoc[], from: number, to: number): CalendarItem[] => docs.flatMap((e) => expand(e, from, to).map((o) => ({
  id: e.id, occurrenceDate: o.occurrenceDate, title: e.title, kind: e.kind, start: o.start, end: o.end, allDay: o.allDay, href: eventHref(e),
  location: e.location ?? '', city: e.city ?? '', status: e.status, repeat: e.repeat ?? 'none', source: e.source, createdBy: (e.createdBy && typeof e.createdBy === 'object' ? e.createdBy.id : e.createdBy) ?? null, updatedAt: e.updatedAt ?? '',
}))).sort((a, b) => a.start.localeCompare(b.start))

async function findEvents(payload: Payload, where: Where): Promise<EventDoc[]> {
  const { docs } = await payload.find({ collection: 'events', where, depth: 1, limit: 1000, overrideAccess: true, pagination: false })
  return docs as unknown as EventDoc[]
}
const published = (kind: Kind | null): Where[] => [{ status: { equals: 'published' } }, ...(kind ? [{ kind: { equals: kind } }] : [])]

export const getRange = unstable_cache(async (from: number, to: number, kind: Kind | null): Promise<CalendarItem[]> => {
  const payload = await getPayload({ config })
  return items(await findEvents(payload, { and: [...published(kind), overlapWhere(from, to)] }), from, to)
}, ['events-range-v1'], { tags: [EVENTS_TAG] })

export async function getAdminRange(payload: Payload, from: number, to: number): Promise<CalendarItem[]> {
  return items(await findEvents(payload, overlapWhere(from, to)), from, to)
}

const html = (d: unknown) => (d && typeof d === 'object' && 'root' in d ? convertLexicalToHTML({ data: d as never }) : '')

export const getEventBySlug = unstable_cache(async (slug: string): Promise<{ event: PublicEvent; upcoming: Occurrence[] } | null> => {
  const payload = await getPayload({ config })
  const [doc] = await findEvents(payload, { slug: { equals: slug } })
  if (!doc || (doc.status !== 'published' && !doc.annual)) return null
  const now = Date.now()
  const upcoming = expand(doc, now, now + 400 * DAY).slice(0, 6)
  return { event: toPublicEvent(doc, html(doc.description)), upcoming }
}, ['events-slug-v1'], { tags: [EVENTS_TAG], revalidate: 3600 })

export const getUpcoming = unstable_cache(async (count: number, kind: Kind | null) => {
  const payload = await getPayload({ config })
  const now = Date.now()
  const docs = await findEvents(payload, { and: [...published(kind), overlapWhere(now, now + 366 * DAY)] })
  const list = docs.flatMap((d) => { const ev = toPublicEvent(d, ''); return expand(d, now, now + 366 * DAY).slice(0, 1).map((occ) => ({ event: ev, occ })) })
  return pickUpcoming(list, now, Math.min(Math.max(count, 1), 12))
}, ['events-upcoming-v1'], { tags: [EVENTS_TAG], revalidate: 900 })

export const getFeedEvents = unstable_cache(async (kind: Kind | null): Promise<PublicEvent[]> => {
  const payload = await getPayload({ config })
  const now = Date.now()
  const from = chicagoWallToUtc(addDays(chicagoParts(now).ymd, -30), 0)
  const docs = await findEvents(payload, { and: [...published(kind), overlapWhere(from, now + 366 * DAY)] })
  return docs.map((d) => toPublicEvent(d, ''))
}, ['events-feed-v1'], { tags: [EVENTS_TAG], revalidate: 3600 })
