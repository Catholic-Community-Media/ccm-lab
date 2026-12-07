import { needsMatching } from '@/lib/schedule/needsMatching'
import { normalizeTitle } from '@/lib/schedule/matchShow'
import type { EwtnEntry, ShowRef } from '@/lib/schedule/types'
import { matchDirectory, type EwtnDirectoryEntry } from './ewtnShowPage'

export const slugify = (t: string) =>
  t.toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export function uniqueSlug(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`
}

export type StubPlan = { name: string; slug: string; hosts?: string; ewtnSlug?: string; aliases?: string[] }

export function planStubs(entries: EwtnEntry[], shows: ShowRef[], takenSlugs: Set<string>, dir: EwtnDirectoryEntry[]): StubPlan[] {
  const taken = new Set(takenSlugs)
  // EWTN spells one show several ways ("Take 2 w/Jerry" / "Take 2 with Jerry", with or without "The"). Spellings that
  // matchShow treats as one show become one stub: named by the most used spelling (needsMatching sorts by count),
  // the rest kept as aliases.
  const groups = new Map<string, string[]>()
  for (const { title } of needsMatching(entries, shows)) {
    const key = normalizeTitle(title)
    groups.set(key, [...(groups.get(key) ?? []), title])
  }
  return [...groups.values()].map(([title, ...others]) => {
    const slug = uniqueSlug(slugify(title), taken)
    taken.add(slug)
    const all = [title, ...others]
    const hosts = entries.find((e) => all.includes(e.title) && e.host)?.host
    const ewtnSlug = all.map((t) => matchDirectory(t, dir)).find(Boolean)
    return { name: title, slug, ...(hosts ? { hosts } : {}), ...(ewtnSlug ? { ewtnSlug } : {}), ...(others.length ? { aliases: others } : {}) }
  })
}
