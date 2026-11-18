'use client'

import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Icon } from '@/components/icons'
import type { NavLink } from '@/lib/siteChromeModel'
import type { MenuItem } from '@/lib/site/publicMenu'
import { ChromeLink } from './ChromeLink'
import { MenuLink, isCurrentPath } from './MenuLink'

const OPEN_DELAY = 120
const CLOSE_DELAY = 200

/**
 * The header's Give button. Give itself always goes straight to the donate link (one tap to give); on desktop a
 * ▾ beside it opens the other ways to give (the Menu & pages column marked "Show under the Give button").
 * Phones get the plain button; those pages are in the menu sheet.
 */
export function GiveMenu({ give, items }: { give: NavLink; items: MenuItem[] | null }) {
  const path = usePathname()
  const uid = useId()
  const panelId = `${uid}-give`
  // The Give button already donates, so a menu entry for the same page would be a duplicate.
  const others = (items ?? []).filter((i) => i.href !== give.href)
  const [opened, setOpened] = useState<{ path: string } | null>(null)
  const open = !!opened && opened.path === path
  const rootRef = useRef<HTMLDivElement>(null)
  const chevRef = useRef<HTMLButtonElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const via = useRef<'hover' | 'click'>('click')
  const focusFirst = useRef(false)

  const close = useCallback(() => {
    clearTimeout(timer.current)
    setOpened(null)
  }, [])

  useEffect(() => {
    if (!open || !focusFirst.current) return
    focusFirst.current = false
    rootRef.current?.querySelector<HTMLElement>(`[id="${CSS.escape(panelId)}"] a`)?.focus()
  }, [open, panelId])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close()
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      close()
      chevRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])
  useEffect(() => () => clearTimeout(timer.current), [])

  if (!others.length) return <ChromeLink link={give} className="btn btn--give site-header__give" />

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    clearTimeout(timer.current)
    if (open && via.current === 'click') return close()
    via.current = 'click'
    focusFirst.current = e.detail === 0
    if (open && focusFirst.current) {
      focusFirst.current = false
      rootRef.current?.querySelector<HTMLElement>(`[id="${CSS.escape(panelId)}"] a`)?.focus()
      return
    }
    setOpened({ path })
  }
  const hoverOk = (e: React.PointerEvent) => e.pointerType !== 'touch' && !window.matchMedia('(hover: none)').matches
  const onEnter = (e: React.PointerEvent) => {
    if (!hoverOk(e)) return
    clearTimeout(timer.current)
    if (open) return
    timer.current = setTimeout(() => {
      via.current = 'hover'
      setOpened({ path })
    }, OPEN_DELAY)
  }
  const onLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hoverOk(e)) return
    clearTimeout(timer.current)
    const root = e.currentTarget
    timer.current = setTimeout(() => {
      // A list opened by click or keyboard stays open, and so does one holding focus.
      if (via.current !== 'hover' || root.contains(document.activeElement)) return
      setOpened(null)
    }, CLOSE_DELAY)
  }
  // Tabbing out closes the list; a null relatedTarget is a click elsewhere (handled above) or a window blur.
  const onBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.relatedTarget) return
    if (open && !e.currentTarget.contains(e.relatedTarget as Node)) close()
  }

  return (
    <div className="give" ref={rootRef} data-open={open || undefined} onPointerEnter={onEnter} onPointerLeave={onLeave} onBlur={onBlur}>
      <ChromeLink link={give} className="btn btn--give site-header__give give__main" />
      <button
        ref={chevRef} type="button" className="btn btn--give give__chev"
        aria-label="More ways to give" aria-expanded={open} aria-controls={panelId}
        onClick={toggle}
      >
        <Icon name="chevron" className="mm-chevron" />
      </button>
      <div id={panelId} className="give__panel" hidden={!open}>
        <ul className="give__list" aria-label="More ways to give">
          {others.map((i, n) => (
            <li key={`${i.label}-${i.href}-${n}`}>
              <MenuLink item={i} className="megamenu__link" current={isCurrentPath(i.href, i.external, path)} onClick={close}>
                {i.label}
              </MenuLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
