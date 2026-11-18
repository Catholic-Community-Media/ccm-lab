import type { Occurrence } from './types'
import type { PublicEvent } from './publicEvent'

/** Next showing of each event that hasn't ended; featured (until featureUntil, else until it ends) first, then by start. */
export function pickUpcoming(items: { event: PublicEvent; occ: Occurrence }[], now: number, count: number) {
  const next = new Map<number, { event: PublicEvent; occ: Occurrence }>()
  for (const it of items) {
    if (Date.parse(it.occ.end) <= now) continue
    const cur = next.get(it.event.id)
    if (!cur || it.occ.start < cur.occ.start) next.set(it.event.id, it)
  }
  const rows = [...next.values()].map((it) => ({ ...it, featured: it.event.featured && now < Date.parse(it.event.featureUntil ?? it.occ.end) }))
  rows.sort((a, b) => Number(b.featured) - Number(a.featured) || a.occ.start.localeCompare(b.occ.start))
  return rows.slice(0, count)
}
