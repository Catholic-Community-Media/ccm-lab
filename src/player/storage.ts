import { isStationKey, type StationKey } from '@/lib/markets'

const KEY = 'ccm.market'

// In-memory copy so a choice still takes effect when storage is blocked (it just isn't remembered).
// undefined = not read yet; null = read, nothing stored. Read once so another tab's choice can't change this tab's market mid-session.
let chosen: StationKey | null | undefined
const listeners = new Set<() => void>()

/** useSyncExternalStore subscription: fires when the market is chosen in this tab. */
export function subscribeMarket(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function readStoredMarket(): StationKey | null {
  if (chosen !== undefined) return chosen
  if (typeof window === 'undefined') return null
  try {
    const v = window.localStorage.getItem(KEY)
    chosen = isStationKey(v) ? v : null
  } catch {
    chosen = null
  }
  return chosen
}

export function storeMarket(key: StationKey): void {
  chosen = key
  listeners.forEach((cb) => cb())
  try {
    window.localStorage.setItem(KEY, key)
  } catch {
    /* private mode / blocked storage: choice just isn't remembered */
  }
}
