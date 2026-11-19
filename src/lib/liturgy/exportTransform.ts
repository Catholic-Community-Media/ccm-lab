/** Ordo `/api/ordo` day (only what we read) → what ccm-lab keeps: Lectionary number and citations. Never text. */
type OrdoSet = { lectionary: string; label?: string; optional?: boolean; citations: string[]; roles?: string[] }
export type OrdoDay = { date: string; celebration: { id: string }; savedChoice: unknown; readings: (OrdoSet & { alternatives?: OrdoSet[] }) | null }
export type LectionarySet = { label?: string; citations: string[]; roles?: string[] }
export type LectionaryEntry = { lectionary: string; sets: LectionarySet[] }

const keep = (s: OrdoSet): LectionarySet => ({ ...(s.label ? { label: s.label } : {}), citations: s.citations, ...(s.roles ? { roles: s.roles } : {}) })

/** null = show the USCCB link only (parish/diocese-specific answer, or nothing known). */
export function toEntry(d: OrdoDay): LectionaryEntry | null {
  if (d.celebration.id.startsWith('local_') || d.savedChoice != null) return null
  const r = d.readings
  if (!r || !r.citations.length) return null
  const sets = [r, ...(r.alternatives ?? [])].filter((s) => !s.optional && s.citations.length).map(keep)
  return { lectionary: r.lectionary, sets }
}
