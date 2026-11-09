import type { ScheduleMarket } from './types'

const H = 3600_000
const MAX_RANGE = 15 * 24 * H

export function parseScheduleQuery(url: URL, nowMs: number): { market: ScheduleMarket; from: number; to: number } | { error: string } {
  const market = url.searchParams.get('market')
  if (market !== 'br' && market !== 'nola') return { error: 'market must be br or nola' }
  const f = url.searchParams.get('from')
  const t = url.searchParams.get('to')
  const from = f ? Date.parse(f) : nowMs - 2 * H
  const to = t ? Date.parse(t) : nowMs + 36 * H
  if (!Number.isFinite(from) || !Number.isFinite(to)) return { error: 'from/to must be ISO dates' }
  if (to <= from || to - from > MAX_RANGE) return { error: 'range must be positive and at most 15 days' }
  return { market, from, to }
}
