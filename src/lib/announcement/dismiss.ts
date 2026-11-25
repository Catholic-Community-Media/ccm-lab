const KEY = 'ccm-announcement-dismissed'
const EVENT = 'ccm-announcement-dismissed'
/** The key of the notice this reader closed ('' / null when none, or when storage is blocked). */
export function readDismissed(): string | null {
  try { return window.localStorage.getItem(KEY) } catch { return null }
}
export function writeDismissed(key: string): void {
  try { window.localStorage.setItem(KEY, key) } catch { /* private mode: it stays closed until reload */ }
  window.dispatchEvent(new Event(EVENT))
}
/** For useSyncExternalStore: this tab's dismissals and other tabs' (storage event). */
export function subscribeDismissed(cb: () => void): () => void {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb) }
}
