export const AUTOSAVE_QUIET_MS = 30_000

export function shouldAutosave(s: { dirty: boolean; busy: boolean; stale: boolean; lastChange: number; now: number; quietMs?: number }): boolean {
  return s.dirty && !s.busy && !s.stale && s.now - s.lastChange >= (s.quietMs ?? AUTOSAVE_QUIET_MS)
}

export function savedAgo(ms: number): string {
  if (ms < 5_000) return 'just now'
  if (ms < 60_000) return `${Math.round(ms / 1000)} s ago`
  return `${Math.round(ms / 60_000)} min ago`
}
