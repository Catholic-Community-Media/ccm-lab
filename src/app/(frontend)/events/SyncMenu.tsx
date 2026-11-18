'use client'
import { useEffect, useRef, useState } from 'react'
import type { Kind } from '@/lib/events/types'
import { googleAddUrl, webcalUrl } from './format'

/** Sync to my calendar: Apple/Outlook (webcal), Google (add by URL), or copy the feed link. Kind follows the chips. */
export function SyncMenu({ siteUrl, kind }: { siteUrl: string; kind: Kind | null }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const feed = `${siteUrl.replace(/\/$/, '')}/events.ics${kind ? `?kind=${kind}` : ''}`
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close) }
  }, [open])
  const copy = async () => {
    try { await navigator.clipboard.writeText(feed); setCopied(true); window.setTimeout(() => setCopied(false), 2500) } catch { window.prompt('Copy this link:', feed) }
  }
  return (
    <div className="evsync" ref={box}>
      <button type="button" className="btn btn--ghost" aria-expanded={open} onClick={() => setOpen((v) => !v)}>Sync to my calendar</button>
      {open ? (
        <div className="evsync__menu" role="menu">
          <a role="menuitem" href={webcalUrl(siteUrl, kind)}>Apple Calendar / Outlook</a>
          <a role="menuitem" href={googleAddUrl(siteUrl, kind)} target="_blank" rel="noopener noreferrer">Google Calendar</a>
          <button role="menuitem" type="button" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
          <p className="evsync__note">Your calendar app checks for new events every few hours.</p>
        </div>
      ) : null}
    </div>
  )
}
