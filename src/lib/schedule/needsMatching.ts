import { matchShow } from './matchShow'
import type { EwtnEntry, ShowRef } from './types'

export function needsMatching(ewtn: EwtnEntry[], shows: ShowRef[]): { title: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const e of ewtn) if (!matchShow(e.title, shows)) counts.set(e.title, (counts.get(e.title) ?? 0) + 1)
  return [...counts].map(([title, count]) => ({ title, count })).sort((a, b) => b.count - a.count || a.title.localeCompare(b.title))
}
