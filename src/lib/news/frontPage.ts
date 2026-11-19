import type { NewsCard } from './types'

export type Section = { id: number; slug: string; name: string; order: number }
const newestFirst = (a: NewsCard, b: NewsCard) => b.publishedAt.localeCompare(a.publishedAt)
const WEEK = 7 * 86_400_000

/** Spec §6: lead = current Top story → CCM story from the last 7 days → newest Featured → newest; 4 secondary; then a row per section. */
export function buildFrontPage(cards: NewsCard[], sections: Section[], now: number) {
  const all = [...cards].sort(newestFirst)
  const tops = all.filter((c) => c.topStoryUntil && Date.parse(c.topStoryUntil) > now).sort((a, b) => b.topStoryUntil!.localeCompare(a.topStoryUntil!))
  const lead = tops[0]
    ?? all.find((c) => c.kind === 'story' && now - Date.parse(c.publishedAt) <= WEEK)
    ?? all.find((c) => c.featured)
    ?? all[0]
    ?? null
  const rest = all.filter((c) => c !== lead)
  const secondary = [...rest.filter((c) => c.featured), ...rest.filter((c) => !c.featured)].slice(0, 4)
  const used = new Set([lead?.key, ...secondary.map((c) => c.key)])
  const rows = [...sections].sort((a, b) => a.order - b.order)
    .map((section) => ({ section, cards: all.filter((c) => c.sectionSlug === section.slug && !used.has(c.key)).slice(0, 4) }))
    .filter((r) => r.cards.length > 0)
  return { lead, secondary, rows }
}
