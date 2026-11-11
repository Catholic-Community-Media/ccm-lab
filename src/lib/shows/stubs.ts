import { needsMatching } from '@/lib/schedule/needsMatching'
import type { EwtnEntry, ShowRef } from '@/lib/schedule/types'
import { matchDirectory, type EwtnDirectoryEntry } from './ewtnShowPage'

export const slugify = (t: string) =>
  t.toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export function uniqueSlug(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`
}

export type StubPlan = { name: string; slug: string; hosts?: string; ewtnSlug?: string }

export function planStubs(entries: EwtnEntry[], shows: ShowRef[], takenSlugs: Set<string>, dir: EwtnDirectoryEntry[]): StubPlan[] {
  const taken = new Set(takenSlugs)
  return needsMatching(entries, shows).map(({ title }) => {
    const slug = uniqueSlug(slugify(title), taken)
    taken.add(slug)
    const hosts = entries.find((e) => e.title === title && e.host)?.host
    const ewtnSlug = matchDirectory(title, dir)
    return { name: title, slug, ...(hosts ? { hosts } : {}), ...(ewtnSlug ? { ewtnSlug } : {}) }
  })
}
