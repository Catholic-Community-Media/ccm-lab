import { LIMITS, TIERS, type Drive, type Tier } from './types'

const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '')
export type CleanShoutout = { firstName: string; place: string; tier: Tier; club: string | null; anonymous: boolean; note: string | null }

export function validateShoutout(raw: unknown, clubNames: string[]): { ok: true; data: CleanShoutout } | { ok: false; errors: Record<string, string> } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const firstName = clean(r.firstName), place = clean(r.place), note = clean(r.note), club = clean(r.club)
  const tier = typeof r.tier === 'string' ? r.tier : 'none'
  const errors: Record<string, string> = {}
  if (!firstName) errors.firstName = 'Enter a first name.'
  else if (firstName.length > LIMITS.name) errors.firstName = `Keep the name under ${LIMITS.name} characters.`
  if (place.length > LIMITS.place) errors.place = `Keep the place under ${LIMITS.place} characters.`
  if (!(TIERS as readonly string[]).includes(tier)) errors.tier = 'Pick a gift level.'
  if (club && !clubNames.includes(club)) errors.club = 'Pick a club from the list.'
  if (note.length > LIMITS.note) errors.note = `Keep the note under ${LIMITS.note} characters.`
  if (Object.keys(errors).length) return { ok: false, errors }
  return { ok: true, data: { firstName, place, tier: tier as Tier, club: club || null, anonymous: r.anonymous === true, note: note || null } }
}

/** Another drive whose dates overlap this one's (only one drive may be active at a time). */
export function overlappingDrive(d: { id?: number; startDate: string; endDate: string }, others: Pick<Drive, 'id' | 'name' | 'startDate' | 'endDate'>[]) {
  return others.find((o) => o.id !== d.id && o.startDate <= d.endDate && d.startDate <= o.endDate) ?? null
}
