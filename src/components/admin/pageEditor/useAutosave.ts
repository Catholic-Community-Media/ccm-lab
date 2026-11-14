'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AUTOSAVE_QUIET_MS, shouldAutosave } from '@/lib/blocks/autosave'

declare global { interface Window { __AUTOSAVE_MS?: number } }

/** Saves a draft after the quiet time and re-renders every tick so "saved 10 s ago" stays fresh. Returns `now`. */
export function useAutosave(o: { enabled: boolean; dirty: boolean; busy: boolean; stale: boolean; lastChange: { current: number }; run: () => void }): number {
  const [now, setNow] = useState(() => Date.now())
  const latest = useRef(o)
  useLayoutEffect(() => {
    latest.current = o
  })
  useEffect(() => {
    // Test hook: window.__AUTOSAVE_MS shortens both the quiet time and the tick.
    const override = typeof window !== 'undefined' ? window.__AUTOSAVE_MS : undefined
    const quietMs = override ?? AUTOSAVE_QUIET_MS
    const id = setInterval(() => {
      const t = Date.now()
      setNow(t)
      const s = latest.current
      if (s.enabled && shouldAutosave({ dirty: s.dirty, busy: s.busy, stale: s.stale, lastChange: s.lastChange.current, now: t, quietMs })) s.run()
    }, override ? Math.max(200, Math.min(override, 5_000)) : 5_000)
    return () => clearInterval(id)
  }, [])
  return now
}
