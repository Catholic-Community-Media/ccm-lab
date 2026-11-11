'use client'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { fromJSON, onNow } from './resolve'
import type { Segment, SegmentJSON } from './types'

const REFRESH_MS = 15 * 60_000

type Market = 'br' | 'nola'
type Store = { segs: Segment[] | null; at: number; inflight: boolean; listeners: Set<() => void>; timer?: ReturnType<typeof setInterval> }
const stores: Record<Market, Store> = {
  br: { segs: null, at: 0, inflight: false, listeners: new Set() },
  nola: { segs: null, at: 0, inflight: false, listeners: new Set() },
}

/** One in-flight request, one shared result and one refresh timer per market, however many components subscribe. */
function load(market: Market) {
  const st = stores[market]
  if (st.inflight) return
  st.inflight = true
  fetch(`/api/schedule?market=${market}`)
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((b: { segments: SegmentJSON[] }) => {
      st.segs = b.segments.map(fromJSON)
      st.at = Date.now()
      st.listeners.forEach((l) => l())
    })
    .catch(() => {
      // Keep the last good segments; stays null only if the first load failed.
    })
    .finally(() => {
      st.inflight = false
    })
}

function subscribe(market: Market, listener: () => void) {
  const st = stores[market]
  st.listeners.add(listener)
  if (!st.timer) st.timer = setInterval(() => load(market), REFRESH_MS)
  if (Date.now() - st.at > REFRESH_MS) load(market)
  return () => {
    st.listeners.delete(listener)
    if (st.listeners.size === 0 && st.timer) {
      clearInterval(st.timer)
      st.timer = undefined
    }
  }
}

export function useSchedule(market: Market | undefined): Segment[] | null {
  // Stable per market: an inline subscribe makes React resubscribe on every render (the 30 s clock tick),
  // which reset the refresh timer and refetched every 30–60 s.
  const sub = useCallback((l: () => void) => (market ? subscribe(market, l) : () => {}), [market])
  const get = useCallback(() => (market ? stores[market].segs : null), [market])
  return useSyncExternalStore(sub, get, () => null)
}

export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

export function useOnNow(market: 'br' | 'nola' | undefined): { current?: Segment; next?: Segment; segments: Segment[] | null; now: number } {
  const segments = useSchedule(market)
  const now = useNow()
  return { ...(segments ? onNow(segments, now) : {}), segments, now }
}
