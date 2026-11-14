'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * The sticky header, tall (vertical logo) at the top of the page and compact (horizontal logo) once scrolled.
 * Two sentinels give hysteresis: it turns compact when the lower one leaves the viewport and tall again only when
 * the top one is back, so the header's own height change (which moves the page) can't make it flicker.
 * Only desktop CSS reacts to `data-tall`; phones keep the compact header.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [tall, setTall] = useState(true)
  const top = useRef<HTMLDivElement>(null)
  const far = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!top.current || !far.current || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === top.current && e.isIntersecting) setTall(true)
        if (e.target === far.current && !e.isIntersecting) setTall(false)
      }
    })
    io.observe(top.current)
    io.observe(far.current)
    return () => io.disconnect()
  }, [])
  return (
    <>
      <div ref={top} className="header-sentinel header-sentinel--top" aria-hidden="true" />
      <div ref={far} className="header-sentinel header-sentinel--far" aria-hidden="true" />
      <header className="site-header" data-tall={tall ? 'true' : 'false'}>
        {children}
      </header>
    </>
  )
}
