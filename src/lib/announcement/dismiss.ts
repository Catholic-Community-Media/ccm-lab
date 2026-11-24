const KEY = 'ccm-announcement-dismissed'
/** The key of the notice this reader closed ('' / null when none, or when storage is blocked). */
export function readDismissed(): string | null {
  try { return window.localStorage.getItem(KEY) } catch { return null }
}
export function writeDismissed(key: string): void {
  try { window.localStorage.setItem(KEY, key) } catch { /* private mode: it stays closed until reload */ }
}
