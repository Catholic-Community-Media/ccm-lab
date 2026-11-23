'use client'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { PledgePublic } from '@/lib/pledge/types'

const Ctx = createContext<PledgePublic | null>(null)
export const usePledge = () => useContext(Ctx)

/** Polls /api/pledge: once on mount (the page may be an hour-old ISR copy), then every 30 s. A failed poll keeps the last good state. */
export function PledgeProvider({ initial, children }: { initial: PledgePublic | null; children: ReactNode }) {
  const [data, setData] = useState(initial)
  useEffect(() => {
    let alive = true
    const tick = async () => {
      try { const r = await fetch('/api/pledge', { cache: 'no-store' }); if (r.ok && alive) setData((await r.json()) as PledgePublic) } catch { /* keep last state */ }
    }
    void tick()
    const t = setInterval(tick, 30_000)
    return () => { alive = false; clearInterval(t) }
  }, [])
  return <Ctx.Provider value={data}>{children}</Ctx.Provider>
}
