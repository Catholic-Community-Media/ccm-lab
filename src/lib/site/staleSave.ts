/** A whole-document save must say which version it was based on; anything else is refused (HTTP 409). */
export const STALE_MESSAGE =
  'Someone else saved a newer version (or this tab is out of date), so your last change was not saved. Reload to see the latest version.'

/** `current` is the stored document's updatedAt (null when it has never been saved; then the base must be 'new'). */
export function isStale(base: unknown, current: string | null | undefined): boolean {
  if (typeof base !== 'string' || !base) return true
  return current ? base !== current : base !== 'new'
}
