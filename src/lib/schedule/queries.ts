import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { SHOWS_TAG } from '@/lib/episodes/types'
import { addDays, chicagoParts, ymdOf } from './chicago'
import { resolveSchedule } from './resolve'
import { SCHEDULE_TAG, type EwtnEntry, type LocalSlot, type OneOff, type ScheduleInputs, type ScheduleMarket, type Segment, type ShowRef } from './types'

const slugOf = (show: any): string | undefined => (show && typeof show === 'object' ? show.slug : undefined)

export const getScheduleInputs = unstable_cache(
  async (): Promise<ScheduleInputs> => {
    const payload = await getPayload({ config })
    const since = addDays(chicagoParts(Date.now()).ymd, -8)
    const [g, slots, overrides, shows, networks] = await Promise.all([
      payload.findGlobal({ slug: 'ewtnSchedule' }),
      payload.find({ collection: 'scheduleSlots', limit: 500, depth: 1, pagination: false }),
      payload.find({ collection: 'scheduleOverrides', where: { or: [{ date: { greater_than_equal: `${since}T00:00:00.000Z` } }, { endDate: { greater_than_equal: `${since}T00:00:00.000Z` } }] }, limit: 500, depth: 1, pagination: false }),
      payload.find({ collection: 'shows', limit: 500, depth: 0, pagination: false }),
      payload.find({ collection: 'networks', limit: 100, depth: 0, pagination: false }),
    ])
    const networkSlug = new Map<unknown, string>(networks.docs.map((n: any): [unknown, string] => [n.id, n.slug]))
    const idOf = (v: any): unknown => (v && typeof v === 'object' ? v.id : v)
    return {
      ewtn: (Array.isArray(g.entries) ? g.entries : []) as EwtnEntry[],
      slots: slots.docs.map((d: any): LocalSlot => ({
        id: String(d.id), title: d.title, host: d.host || undefined, showSlug: slugOf(d.show),
        days: (d.days ?? []).map(Number), start: d.start, end: d.end, market: d.market,
        effectiveFrom: d.effectiveFrom ? ymdOf(d.effectiveFrom) : undefined, effectiveTo: d.effectiveTo ? ymdOf(d.effectiveTo) : undefined,
        live: !!d.live, video: !!d.video, pledgeSegment: !!d.pledgeSegment,
      })),
      overrides: overrides.docs.map((d: any): OneOff => ({
        id: String(d.id), airs: d.airs === 'ewtn' ? 'ewtn' : 'program', date: ymdOf(d.date), endDate: d.endDate ? ymdOf(d.endDate) : undefined, start: d.start, end: d.end, market: d.market,
        title: d.title, host: d.host || undefined, showSlug: slugOf(d.show), live: !!d.live, video: !!d.video, pledgeSegment: !!d.pledgeSegment,
      })),
      shows: shows.docs.map((s: any): ShowRef => ({
        slug: s.slug, name: s.name, visible: !!s.visible, aliases: (s.aliases ?? []).map((a: any) => a.alias).filter(Boolean),
        kind: s.kind === 'national' ? 'national' : 'local',
        networkSlug: s.network != null ? networkSlug.get(idOf(s.network)) : undefined,
      })),
    }
  },
  ['schedule-inputs-v2'],
  { tags: [SCHEDULE_TAG, SHOWS_TAG], revalidate: 3600 },
)

export async function getSchedule(market: ScheduleMarket, fromMs: number, toMs: number): Promise<Segment[]> {
  return resolveSchedule(await getScheduleInputs(), market, fromMs, toMs)
}
