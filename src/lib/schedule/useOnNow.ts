'use client'
import { useEffect, useState } from 'react'
import { fromJSON, onNow } from './resolve'
import type { Segment, SegmentJSON } from './types'

const REFRESH_MS = 15 * 60_000

export function useSchedule(market: 'br' | 'nola' | undefined): Segment[] | null {
  const [segs, setSegs] = useState<Segment[] | null>(null)
  useEffect(() => {
    if (!market) return
    let alive = true
    const load = () =>
      fetch(`/api/schedule?market=${market}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((b: { segments: SegmentJSON[] }) => alive && setSegs(b.segments.map(fromJSON)))
        .catch(() => alive && setSegs(null))
    load()
    const id = setInterval(load, REFRESH_MS)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [market])
  return segs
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
