import type { ShowSummary } from '@/lib/episodes/types'

type NetworkFields = Pick<ShowSummary, 'kind' | 'network'>

export const EWTN_SLUG = 'ewtn'

/** Raw Payload relationship value (populated doc, id, or empty) -> is it EWTN? Empty = EWTN. An unpopulated id is not EWTN (query with depth >= 1). */
export function isEwtnNetwork(n: unknown): boolean {
  if (n == null || n === '') return true
  return typeof n === 'object' && (n as { slug?: string }).slug === EWTN_SLUG
}

/** National AND (no network OR the EWTN network). */
export function isEwtnShow(show: { kind?: string; network?: unknown }): boolean {
  return show.kind === 'national' && isEwtnNetwork(show.network)
}

export function attributionLine(show: NetworkFields): string | undefined {
  if (show.kind !== 'national') return undefined
  const n = show.network
  const label = n?.attributionName?.trim() || (isEwtnNetwork(n) ? 'EWTN Global Catholic Radio' : n?.name?.trim())
  if (!label) return undefined
  return `${/^[aeiou]/i.test(label) ? 'An' : 'A'} ${label} program`
}
