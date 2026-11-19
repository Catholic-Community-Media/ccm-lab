import type { NewsCard } from './types'

export type Section = { id: number; slug: string; name: string; order: number }
const newestFirst = (a: NewsCard, b: NewsCard) => b.publishedAt.localeCompare(a.publishedAt)
const WEEK = 7 * 86_400_000

/** Spec §6: lead = current Top story → CCM news story (not a reflection) from the last 7 days → newest Featured → newest; 4 secondary; then a row per section. */
export function buildFrontPage(cards: NewsCard[], sections: Section[], now: number) {
  const all = [...cards].sort(newestFirst)
  const tops = all.filter((c) => c.topStoryUntil && Date.parse(c.topStoryUntil) > now).sort((a, b) => b.topStoryUntil!.localeCompare(a.topStoryUntil!))
  // A Gospel reflection leads only when it's made the Top story.
  const auto = all.filter((c) => c.storyType !== 'reflection')
  const lead = tops[0]
    ?? auto.find((c) => c.kind === 'story' && now - Date.parse(c.publishedAt) <= WEEK)
    ?? auto.find((c) => c.featured)
    ?? auto[0]
    ?? null
  const rest = all.filter((c) => c !== lead)
  const secondary = [...rest.filter((c) => c.featured), ...rest.filter((c) => !c.featured)].slice(0, 4)
  const used = new Set([lead?.key, ...secondary.map((c) => c.key)])
  const rows = [...sections].sort((a, b) => a.order - b.order)
    .map((section) => ({ section, cards: all.filter((c) => c.sectionSlug === section.slug && !used.has(c.key)).slice(0, 4) }))
    .filter((r) => r.cards.length > 0)
  return { lead, secondary, rows }
}
