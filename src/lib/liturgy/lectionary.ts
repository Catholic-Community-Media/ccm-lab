import table from '@/data/lectionary.json'
import type { LectionaryEntry } from './exportTransform'
import type { ReadingSet } from './types'

const ROLE: Record<string, string> = { first: 'Reading 1', psalm: 'Psalm', second: 'Reading 2', gospel: 'Gospel' }

export function setsFor(e: LectionaryEntry | undefined): ReadingSet[] {
  if (!e) return []
  return e.sets.map((s) => ({ label: s.label ?? null, lines: s.citations.map((citation, i) => ({ label: ROLE[s.roles?.[i] ?? ''] ?? '', citation })) }))
}

/** Citations for a date from the committed Ordo export (2026-11-01 → 2030-12-31); [] outside it. */
export const readingsFor = (ymd: string): ReadingSet[] => setsFor((table as Record<string, LectionaryEntry>)[ymd])
