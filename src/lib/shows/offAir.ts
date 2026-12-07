import { matchShow } from '@/lib/schedule/matchShow'
import type { EwtnEntry } from '@/lib/schedule/types'

/** Days a show may be missing from EWTN's published schedule before its page is hidden. */
export const OFF_AIR_DAYS = 14
/** More hides than this in one run means a schedule/matching problem, not real cancellations: hide none. */
export const MAX_HIDES_PER_RUN = 6

export type OffAirShow = {
  id: number; name: string; aliases: string[]; visible: boolean; producedBy?: string | null
  hasAirtimes: boolean; keepWhenOffAir: boolean; lastOnEwtnAt: string | null; offAirSince: string | null
}
export type OffAirPlan = { seen: number[]; startClock: number[]; hide: number[]; restore: number[]; heldBack: number }

/**
 * Seasonal and dropped EWTN programs (spec: off-air shows, 2026-12-07). A show the sync hid comes back by itself when
 * EWTN airs it again; a show staff hid never does. Shows with their own CCM airtimes, or pinned by staff, are never hidden.
 */
export function planOffAir(shows: OffAirShow[], entries: EwtnEntry[], now: number): OffAirPlan {
  const refs = shows.map((s) => ({ slug: String(s.id), name: s.name, aliases: s.aliases, visible: s.visible }))
  const seenIds = new Set<number>()
  for (const title of new Set(entries.map((e) => e.title))) {
    const m = matchShow(title, refs)
    if (m) seenIds.add(Number(m.slug))
  }
  const plan: OffAirPlan = { seen: [...seenIds], startClock: [], hide: [], restore: [], heldBack: 0 }
  for (const s of shows) {
    if (seenIds.has(s.id)) {
      if (!s.visible && s.offAirSince) plan.restore.push(s.id)
      continue
    }
    if (!s.visible || s.hasAirtimes || s.keepWhenOffAir) continue
    if (!s.lastOnEwtnAt) {
      if (s.producedBy === 'ewtn') plan.startClock.push(s.id)
      continue
    }
    if (now - Date.parse(s.lastOnEwtnAt) >= OFF_AIR_DAYS * 86_400_000) plan.hide.push(s.id)
  }
  if (plan.hide.length > MAX_HIDES_PER_RUN) {
    plan.heldBack = plan.hide.length
    plan.hide = []
  }
  return plan
}
