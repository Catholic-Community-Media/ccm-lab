'use client'
import { useEffect } from 'react'
import { findOnAir } from '@/lib/schedule/onAir'
import './onair.css'

const LABEL_CLASS = 'sched__onair-label'

/** Marks the schedule item airing now (data-onair + screen-reader text); re-checks every minute and when the tab comes back. */
export function OnAirMarker({ scope }: { scope: string }) {
  useEffect(() => {
    const mark = () => {
      const lis = [...document.querySelectorAll<HTMLLIElement>(`${scope} .sched__item[data-start]`)]
      const idx = findOnAir(lis.map((li) => ({ start: Date.parse(li.dataset.start!), end: Date.parse(li.dataset.end!) })), Date.now())
      lis.forEach((li, i) => {
        const on = i === idx
        li.toggleAttribute('data-onair', on)
        const label = li.querySelector(`.${LABEL_CLASS}`)
        if (on && !label) {
          const s = document.createElement('span')
          s.className = `visually-hidden ${LABEL_CLASS}`
          s.textContent = 'On air now'
          li.querySelector('.sched__title')?.prepend(s)
        } else if (!on) label?.remove()
      })
    }
    mark()
    const timer = setInterval(mark, 60_000)
    const onVis = () => { if (document.visibilityState === 'visible') mark() }
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVis) }
  }, [scope])
  return null
}
