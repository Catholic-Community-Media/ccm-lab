import type { ShowSummary } from '@/lib/episodes/types'
import { EWTN_NETWORK_SLUG } from './producedBy'

type NetworkFields = Pick<ShowSummary, 'producedBy'> & { network?: ShowSummary['network'] }

export const EWTN_SLUG = EWTN_NETWORK_SLUG

/** Raw Payload relationship value (populated doc, id, or empty) -> is it EWTN? Empty = EWTN. An unpopulated id is not EWTN (query with depth >= 1). */
export function isEwtnNetwork(n: unknown): boolean {
  if (n == null || n === '') return true
  return typeof n === 'object' && (n as { slug?: string }).slug === EWTN_SLUG
}

export function isEwtnShow(show: { producedBy?: string | null }): boolean {
  return show.producedBy === 'ewtn'
}

export function attributionLine(show: NetworkFields): string | undefined {
  if (!show.producedBy || show.producedBy === 'ccm') return undefined
  const n = show.network
  const label = n?.attributionName?.trim() || (show.producedBy === 'ewtn' ? 'EWTN Global Catholic Radio' : n?.name?.trim())
  if (!label) return undefined
  return `${/^[aeiou]/i.test(label) ? 'An' : 'A'} ${label} program`
}
