import type { ShowSummary } from '@/lib/episodes/types'
import { EWTN_NETWORK_SLUG } from './producedBy'

type NetworkFields = Pick<ShowSummary, 'producedBy'> & { network?: ShowSummary['network'] }

export const EWTN_SLUG = EWTN_NETWORK_SLUG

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
