import { hhmmToMinutes, TIME_OPTIONS, wallTimeLabel, ymdOf } from './chicago'
import type { LocalSlot, MarketScope } from './types'

export type Airtime = {
  id?: string; days: string[]; start: string; end: string; market: MarketScope
  live: boolean; video: boolean; pledgeSegment: boolean; encore: boolean
  effectiveFrom?: string | null; effectiveTo?: string | null
}
export type ShowWithAirtimes = { id: number; name: string; slug: string; hosts?: string | null; airtimes?: Airtime[] | null }

const dateOf = (v?: string | null) => (v ? ymdOf(v) : undefined)

export function slotsFromShows(shows: ShowWithAirtimes[]): LocalSlot[] {
  return shows.flatMap((s) => (s.airtimes ?? []).map((a): LocalSlot => ({
    id: String(a.id), title: s.name, host: s.hosts || undefined, showSlug: s.slug,
    days: a.days.map(Number), start: a.start, end: a.end, market: a.market,
    effectiveFrom: dateOf(a.effectiveFrom), effectiveTo: dateOf(a.effectiveTo),
    live: !!a.live, video: !!a.video, pledgeSegment: !!a.pledgeSegment, encore: !!a.encore,
  })))
}

const WEEK = 7 * 1440
/** Minutes-of-week intervals [s, e) with e ≤ WEEK; a Saturday run past midnight wraps to Sunday. */
function intervals(a: Airtime): [number, number][] {
  const s = hhmmToMinutes(a.start)
  let e = hhmmToMinutes(a.end)
  if (e <= s) e += 1440
  return a.days.map(Number).flatMap((d): [number, number][] => {
    const from = d * 1440 + s, to = d * 1440 + e
    return to <= WEEK ? [[from, to]] : [[from, WEEK], [0, to - WEEK]]
  })
}
const marketsMeet = (a: MarketScope, b: MarketScope) => a === 'both' || b === 'both' || a === b
const datesMeet = (a: Airtime, b: Airtime) =>
  (!a.effectiveTo || !b.effectiveFrom || dateOf(a.effectiveTo)! >= dateOf(b.effectiveFrom)!) &&
  (!b.effectiveTo || !a.effectiveFrom || dateOf(b.effectiveTo)! >= dateOf(a.effectiveFrom)!)
const clash = (a: Airtime, b: Airtime) =>
  marketsMeet(a.market, b.market) && datesMeet(a, b) && intervals(a).some(([s1, e1]) => intervals(b).some(([s2, e2]) => s1 < e2 && s2 < e1))

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const ORDER = [1, 2, 3, 4, 5, 6, 0]
function daysLabel(days: string[]): string {
  const on = ORDER.filter((d) => days.includes(String(d)))
  if (on.length === 7) return 'Daily'
  const parts: string[] = []
  for (let i = 0; i < on.length; ) {
    let j = i
    while (j + 1 < on.length && ORDER.indexOf(on[j + 1]) === ORDER.indexOf(on[j]) + 1) j++
    parts.push(j - i >= 2 ? `${DAY[on[i]]}–${DAY[on[j]]}` : on.slice(i, j + 1).map((d) => DAY[d]).join(', '))
    i = j + 1
  }
  return parts.join(', ')
}
const upper = (min: number) => wallTimeLabel(min % 1440).toUpperCase()
const MARKET_WORDS: Record<MarketScope, string> = { both: 'both markets', br: 'Baton Rouge', nola: 'New Orleans' }
export const describeAirtime = (a: Airtime) => `${daysLabel(a.days)} ${upper(hhmmToMinutes(a.start))}–${upper(hhmmToMinutes(a.end))}`

/** Messages for every clash between `mine` and other shows' airtimes (and within `mine`). Empty = fine. */
export function findOverlaps(mine: { showId: number | null; showName: string; airtimes: Airtime[] }, others: ShowWithAirtimes[]): string[] {
  const out: string[] = []
  mine.airtimes.forEach((a, i) => {
    for (const b of mine.airtimes.slice(i + 1)) if (clash(a, b)) out.push(`Two of ${mine.showName}’s airtimes overlap (${describeAirtime(a)})`)
    for (const s of others) {
      if (mine.showId != null && s.id === mine.showId) continue
      for (const b of s.airtimes ?? []) if (clash(a, b)) out.push(`Overlaps ${s.name} (${describeAirtime(b)}, ${MARKET_WORDS[b.market]})`)
    }
  })
  return [...new Set(out)]
}

const TIMES = new Set(TIME_OPTIONS.map((o) => o.value))
const MARKETS = new Set(['both', 'br', 'nola'])
const YMD = /^\d{4}-\d{2}-\d{2}/

export function parseAirtime(raw: unknown): { ok: true; airtime: Airtime } | { ok: false; error: string } {
  const r = (raw ?? {}) as Record<string, unknown>
  const days = Array.isArray(r.days) ? [...new Set(r.days.map(String))].filter((d) => /^[0-6]$/.test(d)) : []
  if (!days.length) return { ok: false, error: 'Pick at least one day.' }
  const start = String(r.start ?? ''), end = String(r.end ?? '')
  if (!TIMES.has(start) || start === '24:00' || !TIMES.has(end) || end === '00:00') return { ok: false, error: 'Pick a start and end time.' }
  if (start === end) return { ok: false, error: 'The end time must differ from the start.' }
  const market = String(r.market ?? 'both')
  if (!MARKETS.has(market)) return { ok: false, error: 'Pick a market.' }
  const live = r.live === true, encore = r.encore === true
  if (live && encore) return { ok: false, error: 'An airtime can’t be both Live and Encore.' }
  const date = (v: unknown) => (typeof v === 'string' && YMD.test(v) ? v : null)
  const airtime: Airtime = {
    days: days.sort((a, b) => Number(a) - Number(b)), start, end, market: market as MarketScope,
    live, video: r.video === true, pledgeSegment: r.pledgeSegment === true, encore,
    ...(typeof r.id === 'string' ? { id: r.id } : {}),
    ...(date(r.effectiveFrom) ? { effectiveFrom: date(r.effectiveFrom) } : {}),
    ...(date(r.effectiveTo) ? { effectiveTo: date(r.effectiveTo) } : {}),
  }
  return { ok: true, airtime }
}
