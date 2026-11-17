// src/lib/forms/spam.ts
import type { SubmissionRow } from './types'

const MIN_MS = 3_000
const MAX_MS = 24 * 3_600_000
const MAX_LINKS = 3

export const countLinks = (text: string): number => (text.match(/\bhttps?:\/\/|\bwww\./gi) ?? []).length

/** Silent spam rules (spec §5); the caller rate-limits separately. 'drop' → answer success, store and send nothing. */
export function spamVerdict(i: { hp: unknown; t: unknown; now: number; rows: SubmissionRow[] }): 'ok' | 'drop' {
  if (typeof i.hp === 'string' ? i.hp !== '' : i.hp != null) return 'drop'
  const t = typeof i.t === 'number' ? i.t : typeof i.t === 'string' && /^\d+$/.test(i.t) ? Number(i.t) : NaN
  const age = i.now - t
  if (!Number.isFinite(age) || age < MIN_MS || age > MAX_MS) return 'drop'
  if (i.rows.reduce((n, r) => n + countLinks(r.value), 0) > MAX_LINKS) return 'drop'
  return 'ok'
}
