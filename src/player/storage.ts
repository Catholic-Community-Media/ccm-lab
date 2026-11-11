import type { MarketKey } from '@/lib/markets'

const KEY = 'ccm.market'

// In-memory copy so a choice still takes effect when storage is blocked (it just isn't remembered).
let chosen: MarketKey | null = null
const listeners = new Set<() => void>()

/** useSyncExternalStore subscription: fires when the market is chosen in this tab. */
export function subscribeMarket(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function readStoredMarket(): MarketKey | null {
  if (chosen) return chosen
  try {
    const v = window.localStorage.getItem(KEY)
    return v === 'br' || v === 'nola' ? v : null
  } catch {
    return null
  }
}

export function storeMarket(key: MarketKey): void {
  chosen = key
  listeners.forEach((cb) => cb())
  try {
    window.localStorage.setItem(KEY, key)
  } catch {
    /* private mode / blocked storage: choice just isn't remembered */
  }
}
