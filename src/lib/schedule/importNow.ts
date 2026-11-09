import { hasRole } from '@/access/roles'

export const IMPORT_COOLDOWN_MS = 60_000

/** Auth + cooldown rules for the "Import EWTN now" endpoint. */
export function importNowDecision(
  user: { role?: string | null } | null | undefined,
  lastAttemptAt: string | null | undefined,
  nowMs: number,
): { status: 401 | 403 | 429 } | { status: 'go' } {
  if (!user) return { status: 401 }
  if (!hasRole(user, 'admin', 'editor')) return { status: 403 }
  const last = lastAttemptAt ? Date.parse(lastAttemptAt) : NaN
  if (Number.isFinite(last) && nowMs - last < IMPORT_COOLDOWN_MS) return { status: 429 }
  return { status: 'go' }
}
