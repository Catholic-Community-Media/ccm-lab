'use client'
import { usePathname } from 'next/navigation'
import { useId, useState, useSyncExternalStore, type ReactNode } from 'react'
import { isNavLinkActive, type NavIcon, type NavLink } from '@/lib/staff/nav'
import { NavGroupIcon } from './NavIcons'

const KEY = 'ccm-nav-open:'
const read = (label: string): boolean | null => { try { const v = localStorage.getItem(KEY + label); return v === null ? null : v === '1' } catch { return null } }
const EVENT = 'ccm-nav-open'
const save = (label: string, open: boolean) => { try { localStorage.setItem(KEY + label, open ? '1' : '0') } catch { /* private window */ } window.dispatchEvent(new Event(EVENT)) }
const subscribe = (cb: () => void) => { window.addEventListener(EVENT, cb); window.addEventListener('storage', cb); return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb) } }

/** One sidebar group: a blue header with its icon that opens and closes. The group holding the current screen is always open; others remember what you chose. */
export function StaffNavGroup({ label, icon, links, children }: { label: string; icon: NavIcon; links: NavLink[]; children: ReactNode }) {
  const pathname = usePathname() ?? ''
  const current = links.some((l) => isNavLinkActive(l, pathname))
  // What this person last chose for the group (browser storage; the server render starts closed).
  const chosen = useSyncExternalStore(subscribe, () => read(label), () => null)
  // The current screen's group opens by itself; closing it lasts until you move to another screen.
  const [closedOn, setClosedOn] = useState<string | null>(null)
  const open = current ? closedOn !== pathname : (chosen ?? false)
  const id = useId()
  return (
    <div className={`ccm-nav__group${open ? ' ccm-nav__group--open' : ''}${current ? ' ccm-nav__group--current' : ''}`}>
      <button type="button" className="ccm-nav__head" aria-expanded={open} aria-controls={id}
        onClick={() => (current ? setClosedOn(open ? pathname : null) : save(label, !open))}>
        <NavGroupIcon name={icon} />
        <span className="ccm-nav__head-label">{label}</span>
        <svg className="ccm-nav__chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
      </button>
      <div id={id} className="ccm-nav__items" hidden={!open}>{children}</div>
    </div>
  )
}
