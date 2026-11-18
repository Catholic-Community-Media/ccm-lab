import { slugify, uniqueSlug } from '@/lib/shows/stubs'
import type { Airtime, ShowWithAirtimes } from './airtimes'
import { matchShow, normalizeTitle } from './matchShow'
import type { MarketScope } from './types'

export type LegacySlot = {
  id: number; title: string; host?: string | null; show?: number | null; days: string[]; start: string; end: string; market: MarketScope
  live?: boolean; video?: boolean; pledgeSegment?: boolean; effectiveFrom?: string | null; effectiveTo?: string | null
}
type ShowLike = ShowWithAirtimes & { aliases?: string[]; visible?: boolean }
export type SlotMove = {
  slotId: number; title: string; renamed: boolean
  target: { kind: 'existing'; showId: number; showName: string } | { kind: 'new'; name: string; slug: string; hosts?: string }
  airtime: Airtime
}

/** Spec §6: linked → its show; unlinked → name match (matchShow) → else one new show per distinct title. */
export function planSlotMoves(slots: LegacySlot[], shows: ShowLike[]): SlotMove[] {
  const refs = shows.map((s) => ({ slug: s.slug, name: s.name, visible: s.visible ?? true, aliases: s.aliases ?? [] }))
  const taken = new Set(shows.map((s) => s.slug))
  const planned = new Map<string, { name: string; slug: string; hosts?: string }>()
  return slots.map((sl): SlotMove => {
    const airtime: Airtime = {
      days: sl.days, start: sl.start, end: sl.end, market: sl.market,
      live: !!sl.live, video: !!sl.video, pledgeSegment: !!sl.pledgeSegment, encore: false,
      ...(sl.effectiveFrom ? { effectiveFrom: sl.effectiveFrom } : {}), ...(sl.effectiveTo ? { effectiveTo: sl.effectiveTo } : {}),
    }
    const linked = sl.show != null ? shows.find((s) => s.id === sl.show) : undefined
    const matched = linked ?? (() => { const r = matchShow(sl.title, refs); return r ? shows.find((s) => s.slug === r.slug) : undefined })()
    if (matched) return { slotId: sl.id, title: sl.title, renamed: normalizeTitle(sl.title) !== normalizeTitle(matched.name), target: { kind: 'existing', showId: matched.id, showName: matched.name }, airtime }
    const key = normalizeTitle(sl.title)
    let p = planned.get(key)
    if (!p) {
      const slug = uniqueSlug(slugify(sl.title), taken)
      taken.add(slug)
      p = { name: sl.title.trim(), slug, ...(sl.host ? { hosts: sl.host } : {}) }
      planned.set(key, p)
    }
    return { slotId: sl.id, title: sl.title, renamed: false, target: { kind: 'new', ...p }, airtime }
  })
}
