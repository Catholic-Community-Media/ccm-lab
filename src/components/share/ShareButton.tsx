'use client'
import { useRef, useState } from 'react'
import { Icon } from '@/components/icons'
import { shareLinks } from '@/lib/share'
import './share.css'

/** The device's share sheet; a small menu of plain links where there isn't one (spec §10b). */
export function ShareButton({ url, title, text }: { url: string; title: string; text?: string }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const share = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) { await navigator.share({ title, text, url }).catch(() => {}); return }
    setOpen((o) => !o)
  }
  const copy = async () => { await navigator.clipboard?.writeText(url).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 2000) }
  const l = shareLinks(url, title)
  return (
    <div className="share" ref={menu} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false) }}>
      <button type="button" className="ui-btn ui-btn--ghost share__btn" aria-expanded={open} onClick={() => void share()}><Icon name="share" /> Share</button>
      {open ? (
        <div className="share__menu" role="menu">
          <a role="menuitem" href={l.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
          <a role="menuitem" href={l.x} target="_blank" rel="noopener noreferrer">X</a>
          <a role="menuitem" href={l.email}>Email</a>
          <button role="menuitem" type="button" onClick={() => void copy()}>{copied ? 'Link copied' : 'Copy link'}</button>
        </div>
      ) : null}
    </div>
  )
}
