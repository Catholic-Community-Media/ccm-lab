export const AUTOSAVE_QUIET_MS = 30_000

export function shouldAutosave(s: { dirty: boolean; busy: boolean; stale: boolean; lastChange: number; now: number; quietMs?: number }): boolean {
  return s.dirty && !s.busy && !s.stale && s.now - s.lastChange >= (s.quietMs ?? AUTOSAVE_QUIET_MS)
}

export function savedAgo(ms: number): string {
  if (ms < 5_000) return 'just now'
  if (ms < 60_000) return `${Math.round(ms / 1000)} s ago`
  return `${Math.round(ms / 60_000)} min ago`
}

/**
 * JSON of a layout with object keys sorted, for "has it changed?" checks. Puck rebuilds blocks that own slots (Columns) with
 * their slot props first, and the database returns keys in its own order, so plain JSON.stringify would see a no-op as an edit.
 */
export function layoutJson(v: unknown): string {
  return JSON.stringify(v, (_k, val: unknown) =>
    val && typeof val === 'object' && !Array.isArray(val)
      ? Object.fromEntries(Object.keys(val as Record<string, unknown>).sort().map((k) => [k, (val as Record<string, unknown>)[k]]))
      : val,
  )
}
