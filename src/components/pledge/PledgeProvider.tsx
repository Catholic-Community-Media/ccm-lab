'use client'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { PledgePublic } from '@/lib/pledge/types'

const Ctx = createContext<PledgePublic | null>(null)
export const usePledge = () => useContext(Ctx)

/** Polling (cost report 2026-11-23): every 30 s while a drive is on, every 10 min otherwise, and again whenever the tab comes back into view. */
const FAST = 30_000
const SLOW = 10 * 60_000

/** Polls /api/pledge: once on mount (the page may be an hour-old ISR copy), then on the schedule above. A failed poll keeps the last good state. */
export function PledgeProvider({ initial, children }: { initial: PledgePublic | null; children: ReactNode }) {
  const [data, setData] = useState(initial)
  const active = !!data && data.state !== 'off'
  useEffect(() => {
    let alive = true
    const tick = async () => {
      try { const r = await fetch('/api/pledge', { cache: 'no-store' }); if (r.ok && alive) setData((await r.json()) as PledgePublic) } catch { /* keep last state */ }
    }
    void tick()
    const t = setInterval(tick, active ? FAST : SLOW)
    const onShow = () => { if (document.visibilityState === 'visible') void tick() }
    document.addEventListener('visibilitychange', onShow)
    return () => { alive = false; clearInterval(t); document.removeEventListener('visibilitychange', onShow) }
  }, [active])
  return <Ctx.Provider value={data}>{children}</Ctx.Provider>
}
