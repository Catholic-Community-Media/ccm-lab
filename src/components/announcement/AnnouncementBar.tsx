'use client'
import { ChevronDown, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { usePledge } from '@/components/pledge/PledgeProvider'
import { readDismissed, subscribeDismissed, writeDismissed } from '@/lib/announcement/dismiss'
import type { AnnouncementPublic } from '@/lib/announcement/types'
import { announcementVisible, pledgeShowing } from '@/lib/announcement/visible'
import { SEASON_COLORS, seasonVars } from '@/lib/liturgy/colors'
import { ANNOUNCEMENT_ICON_COMPONENTS } from './icons'
import './announce.css'

/**
 * The notice under the header. First paint uses the server's copy and render time (no hydration mismatch); then it reads
 * the reader's dismissal (localStorage, shared across tabs), re-fetches /api/announcement (the page may be an hour-old ISR copy) on mount and when the tab
 * comes back, and re-checks Starts/Ends every minute. Phones clamp to two lines with More/Less when the text overflows.
 */
export function AnnouncementBar({ initial, renderedAt }: { initial: AnnouncementPublic | null; renderedAt: number }) {
  const pledge = usePledge()
  const [a, setA] = useState(initial)
  const [now, setNow] = useState(renderedAt)
  const dismissed = useSyncExternalStore(subscribeDismissed, readDismissed, () => null)
  const [open, setOpen] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const textRef = useRef<HTMLDivElement>(null)
  const textId = useId()

  useEffect(() => {
    let alive = true
    const load = async () => {
      try { const r = await fetch('/api/announcement', { cache: 'no-store' }); if (r.ok && alive) setA((await r.json()) as AnnouncementPublic | null) } catch { /* keep the last copy */ }
      finally { if (alive) setNow(Date.now()) }
    }
    void load()
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    const onShow = () => { if (document.visibilityState === 'visible') void load() }
    document.addEventListener('visibilitychange', onShow)
    return () => { alive = false; clearInterval(timer); document.removeEventListener('visibilitychange', onShow) }
  }, [])

  const visible = !!a && announcementVisible(a, { now, pledgeShowing: pledgeShowing(pledge), dismissedKey: dismissed })

  useEffect(() => {
    const el = textRef.current
    if (!el || open) return
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1)
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [visible, open, a?.html])

  if (!a || !visible) return null
  const Icon = a.icon === 'none' ? null : ANNOUNCEMENT_ICON_COMPONENTS[a.icon]
  const darkInk = a.tone === 'gold' || (a.season !== null && SEASON_COLORS[a.season].on !== '#ffffff')
  return (
    <section className={`announce announce--${a.tone}`} style={a.season ? seasonVars(a.season) : undefined} data-ink={darkInk ? 'dark' : undefined} aria-label="Announcement" data-open={open ? 'true' : undefined}>
      <div className="announce__inner">
        {Icon ? <Icon className="announce__icon" aria-hidden="true" focusable="false" /> : null}
        <div ref={textRef} id={textId} className="announce__text" dangerouslySetInnerHTML={{ __html: a.html }} />
        {overflows || open ? (
          <button type="button" className="announce__more" aria-expanded={open} aria-controls={textId} onClick={() => setOpen((o) => !o)}>
            {open ? 'Less' : 'More'}<ChevronDown className="announce__chev" aria-hidden="true" focusable="false" />
          </button>
        ) : null}
        <button type="button" className="announce__close" aria-label="Dismiss announcement" onClick={() => writeDismissed(a.key)}>
          <X aria-hidden="true" focusable="false" />
        </button>
      </div>
    </section>
  )
}
