import type { ShowSummary } from '@/lib/episodes/types'

type NetworkFields = Pick<ShowSummary, 'kind' | 'network' | 'networkName'>

/** Short display name ("EWTN", "Ave Maria Radio", custom name); undefined for local shows or a blank custom name. */
export function networkShortName(show: NetworkFields): string | undefined {
  if (show.kind !== 'national') return undefined
  if (show.network === 'ave-maria') return 'Ave Maria Radio'
  if (show.network === 'other') return show.networkName?.trim() || undefined
  return 'EWTN'
}

export function networkLabel(show: NetworkFields): string | undefined {
  if (show.kind !== 'national') return undefined
  const short = networkShortName(show)
  return short === 'EWTN' ? 'EWTN Global Catholic Radio' : short
}

export function attributionLine(show: NetworkFields): string | undefined {
  const label = networkLabel(show)
  if (!label) return undefined
  return `${/^[aeiou]/i.test(label) ? 'An' : 'A'} ${label} program`
}
