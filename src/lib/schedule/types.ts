import type { ProducedBy } from '@/lib/shows/producedBy'
export const SCHEDULE_TAG = 'schedule'

export type Airing = 'live' | 'encore'
export type ScheduleMarket = 'br' | 'nola'
export type MarketScope = ScheduleMarket | 'both'
export type SegmentSource = 'ewtn' | 'local' | 'override'

/** One EWTN program (UTC ISO instants). `title` has "(LIVE)"/"(Encore)" removed into `airing`. */
export type EwtnEntry = { start: string; end: string; title: string; host?: string; airing?: Airing }

/** Weekly local slot. Times are Chicago wall clock "HH:MM"; end "24:00" = midnight; end ≤ start = runs past midnight. */
export type LocalSlot = {
  id: string; title: string; host?: string; showSlug?: string
  days: number[] // 0 = Sunday
  start: string; end: string; market: MarketScope
  effectiveFrom?: string; effectiveTo?: string // YYYY-MM-DD, inclusive
  live: boolean; video: boolean; pledgeSegment: boolean; encore: boolean
}

/**
 * One-off change on a Chicago date, or every day from `date` to `endDate` (inclusive).
 * `airs: 'ewtn'` cancels local programming in that window and shows EWTN instead.
 */
export type OneOff = {
  id: string; airs: 'program' | 'ewtn'; date: string; endDate?: string; start: string; end: string; market: MarketScope
  title: string; host?: string; showSlug?: string; note?: string
  live: boolean; video: boolean; pledgeSegment: boolean
}

/** `producedBy` gives the program guide its types (CCM = local, EWTN, Another provider = partner). */
export type ShowRef = { slug: string; name: string; aliases: string[]; visible: boolean; producedBy?: ProducedBy }

export type ScheduleInputs = { ewtn: EwtnEntry[]; slots: LocalSlot[]; overrides: OneOff[]; shows: ShowRef[] }

/** A resolved, non-overlapping piece of the timeline (epoch ms). */
export type Segment = {
  start: number; end: number; title: string; host?: string; showSlug?: string
  source: SegmentSource; airing?: Airing; estimated?: boolean
  video: boolean; pledgeSegment: boolean; refId?: string
}

export type SegmentJSON = Omit<Segment, 'start' | 'end'> & { start: string; end: string }
