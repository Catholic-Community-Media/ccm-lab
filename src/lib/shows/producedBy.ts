import type { ProgramType } from '@/lib/schedule/programType'

/** Who makes a show (spec §2). All three are always offered; EWTN is never an empty default. */
export const PRODUCED_BY_OPTIONS = [
  { label: 'CCM', value: 'ccm' },
  { label: 'EWTN', value: 'ewtn' },
  { label: 'Another provider', value: 'other' },
] as const
export type ProducedBy = (typeof PRODUCED_BY_OPTIONS)[number]['value']
export const EWTN_NETWORK_SLUG = 'ewtn'

/** The pre-Plan-9 rule: local → CCM; national with no network or the EWTN network → EWTN; any other network → Another provider. */
export function producedByFrom(kind?: string | null, networkSlug?: string | null): ProducedBy {
  if (kind !== 'national') return 'ccm'
  return networkSlug && networkSlug !== EWTN_NETWORK_SLUG ? 'other' : 'ewtn'
}

export function programTypeOf(p?: ProducedBy | null): ProgramType {
  return p === 'other' ? 'partner' : p === 'ewtn' ? 'ewtn' : 'local'
}

/** Only "Another provider" has a network; clear it when producedBy is in the save and says otherwise. */
export const networkFor = <T>(producedBy: string | undefined, existing: T) => (producedBy && producedBy !== 'other' ? null : existing)
