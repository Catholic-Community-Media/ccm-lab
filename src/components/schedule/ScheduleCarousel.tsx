'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '@/components/icons'
import { nextScrollLeft } from './carouselStep'
import './carousel.css'

const DESKTOP = '(min-width: 64rem)'

/** Desktop: the week as one scrolling row with ‹ › (one day per press), opened at today. Phones/tablets: children unchanged (CSS). */
export function ScheduleCarousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })

  useEffect(() => {
    const el = track.current
    if (!el) return
    const update = () => setEdge({ start: el.scrollLeft <= 1, end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 1 })
    if (window.matchMedia(DESKTOP).matches) {
      const today = el.querySelector<HTMLElement>('.sched__day[data-today]')
      if (today) el.scrollLeft = today.offsetLeft - el.offsetLeft
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => { el.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [])

  const go = (dir: 1 | -1) => {
    const el = track.current
    const col = el?.querySelector<HTMLElement>('.sched__day')
    const week = el?.querySelector<HTMLElement>('.sched__week')
    if (!el || !col || !week) return
    const gap = parseFloat(getComputedStyle(week).columnGap) || 0
    el.scrollTo({ left: nextScrollLeft(el.scrollLeft, col.offsetWidth, gap, dir, el.scrollWidth - el.clientWidth), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  return (
    <div className="sched-carousel">
      <div className="sched-carousel__nav">
        <button type="button" className="sched-carousel__btn sched-carousel__btn--prev" aria-label="Previous day" disabled={edge.start} onClick={() => go(-1)}><Icon name="chevron" /></button>
        <button type="button" className="sched-carousel__btn" aria-label="Next day" disabled={edge.end} onClick={() => go(1)}><Icon name="chevron" /></button>
      </div>
      <div ref={track} className="sched-carousel__track" role="region" aria-label="Week schedule" tabIndex={0}>{children}</div>
    </div>
  )
}
