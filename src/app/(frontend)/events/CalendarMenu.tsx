'use client'
import { useEffect, useRef, useState } from 'react'
import type { Kind } from '@/lib/events/types'
import { googleAddUrl, webcalUrl } from './format'

/** One calendar-icon menu next to List | Month: sync (Apple/Outlook, Google, copy link) and print. Kind follows the chips. */
export function CalendarMenu({ siteUrl, kind, month }: { siteUrl: string; kind: Kind | null; month: string }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [shownMonth, setShownMonth] = useState(month)
  const box = useRef<HTMLDivElement>(null)
  const feed = `${siteUrl.replace(/\/$/, '')}/events.ics${kind ? `?kind=${kind}` : ''}`
  const k = kind ? `&kind=${kind}` : ''
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close) }
  }, [open])
  const toggle = () => {
    // The month grid updates ?month= as visitors page through it; print what they're looking at.
    if (!open) setShownMonth(new URL(window.location.href).searchParams.get('month') || month)
    setOpen((v) => !v)
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(feed); setCopied(true); window.setTimeout(() => setCopied(false), 2500) } catch { window.prompt('Copy this link:', feed) }
  }
  return (
    <div className="evmenu" ref={box}>
      <button type="button" className="evmenu__btn" aria-expanded={open} aria-haspopup="true" aria-label="Sync and print" title="Sync and print" onClick={toggle}>
        <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
          <rect x="2.5" y="4" width="15" height="13.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M2.5 8.5h15M6.5 2.5v3M13.5 2.5v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open ? (
        <div className="evmenu__menu" role="menu">
          <p className="evmenu__head">Sync to my calendar</p>
          <a role="menuitem" href={webcalUrl(siteUrl, kind)}>Apple Calendar / Outlook</a>
          <a role="menuitem" href={googleAddUrl(siteUrl, kind)} target="_blank" rel="noopener noreferrer">Google Calendar</a>
          <button role="menuitem" type="button" onClick={copy}>{copied ? 'Link copied' : 'Copy calendar link'}</button>
          <p className="evmenu__note">Your calendar app checks for new events every few hours.</p>
          <hr />
          <p className="evmenu__head">Print</p>
          <a role="menuitem" href={`/events/print?view=month&month=${shownMonth}${k}`}>Print calendar</a>
          <a role="menuitem" href={`/events/print?view=list${k}`}>Print event list</a>
        </div>
      ) : null}
    </div>
  )
}
