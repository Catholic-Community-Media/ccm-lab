import { addDays, chicagoParts, chicagoWallToUtc } from './chicago'
import type { EwtnEntry } from './types'

export const MIN_ENTRIES = 50
export const EWTN_URL = 'https://www.ewtn.com/radio/schedule'
export const EWTN_UA = 'CCM-Lab-Schedule/1.0 (+https://catholiccommunityradio.org)'
const IMPORT_MINUTES = 2 * 60 // 2:00 AM Chicago

export function isImportDue(importedAt: string | null | undefined, nowMs: number): boolean {
  if (!importedAt) return true
  const today = chicagoParts(nowMs).ymd
  let boundary = chicagoWallToUtc(today, IMPORT_MINUTES)
  if (nowMs < boundary) boundary = chicagoWallToUtc(addDays(today, -1), IMPORT_MINUTES)
  return Date.parse(importedAt) < boundary
}

export function mergeEwtnBatch(prev: EwtnEntry[], next: EwtnEntry[], nowMs: number): EwtnEntry[] {
  const firstNew = next[0]?.start ?? '9999'
  const cutoff = new Date(nowMs - 8 * 86_400_000).toISOString()
  return [...prev.filter((p) => p.end <= firstNew && p.end >= cutoff), ...next]
}
