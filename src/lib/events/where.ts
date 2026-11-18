/** An event's place: all parts optional (some events have no location). */
export type WhereParts = { location?: string | null; address?: string | null; city?: string | null; state?: string | null; zip?: string | null }

const t = (v: string | null | undefined) => (v ?? '').trim()
/** "Metairie, LA 70001"; the state alone (it defaults to LA) isn't a location. */
function cityLine(p: WhereParts): string {
  if (!t(p.city) && !t(p.zip)) return ''
  return [t(p.city), [t(p.state), t(p.zip)].filter(Boolean).join(' ')].filter(Boolean).join(', ')
}

/** Event page: place, street address, city line. */
export const whereLines = (p: WhereParts): string[] => [t(p.location), t(p.address), cityLine(p)].filter(Boolean)
/** Calendar list and Home: place and city. */
export const whereShort = (p: WhereParts): string => [t(p.location), t(p.city)].filter(Boolean).join(', ')
/** Calendar file and emails: everything. */
export const whereFull = (p: WhereParts): string => whereLines(p).join(', ')
/** Map search: the street address when there is one (more exact), else the place. */
export function mapQuery(p: WhereParts): string | null {
  const q = [t(p.address) || t(p.location), cityLine(p)].filter(Boolean).join(', ')
  return q || null
}
