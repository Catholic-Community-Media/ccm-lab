'use client'

import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/icons'
import type { MenuColumn, MenuItem, PublicMenu } from '@/lib/site/publicMenu'
import { MenuLink, isCurrentPath } from './MenuLink'

const GROUP_LIMIT = 8
const OPEN_DELAY = 120
const CLOSE_DELAY = 200

export function MegaMenu({ menu }: { menu: PublicMenu }) {
  const path = usePathname()
  // The panel belongs to the route it was opened on, so a route change closes it without an effect.
  const [opened, setOpened] = useState<{ id: string; path: string } | null>(null)
  const openId = opened && opened.path === path ? opened.id : null
  const setOpenId = useCallback((id: string | null) => setOpened(id ? { id, path } : null), [path])
  const navRef = useRef<HTMLElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const via = useRef<'hover' | 'click'>('click')
  const focusFirst = useRef(false)

  const clearTimer = () => clearTimeout(timer.current)
  const close = useCallback(() => {
    clearTimeout(timer.current)
    setOpenId(null)
  }, [setOpenId])

  useEffect(() => {
    if (!openId || !focusFirst.current) return
    focusFirst.current = false
    navRef.current?.querySelector<HTMLElement>(`#mm-${CSS.escape(openId)} a`)?.focus()
  }, [openId])

  useEffect(() => {
    if (!openId) return
    const onPointerDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) close()
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const trigger = navRef.current?.querySelector<HTMLElement>(`[data-mm-trigger="${CSS.escape(openId)}"]`)
      close()
      trigger?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [openId, close])

  const toggle = (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    clearTimer()
    const keyboard = e.detail === 0
    if (openId === id && via.current === 'click') return close()
    via.current = 'click'
    setOpenId(id)
    // Keyboard activation moves focus to the first link in the panel (once it is shown).
    focusFirst.current = keyboard && openId !== id
    if (keyboard && openId === id) navRef.current?.querySelector<HTMLElement>(`#mm-${CSS.escape(id)} a`)?.focus()
  }

  const hoverOk = (e: React.PointerEvent) =>
    e.pointerType !== 'touch' && !window.matchMedia('(hover: none)').matches
  const onEnter = (id: string, e: React.PointerEvent) => {
    if (!hoverOk(e)) return
    clearTimer()
    if (openId === id) return
    timer.current = setTimeout(() => {
      via.current = 'hover'
      setOpenId(id)
    }, OPEN_DELAY)
  }
  const onLeave = (e: React.PointerEvent<HTMLLIElement>) => {
    if (!hoverOk(e)) return
    clearTimer()
    const column = e.currentTarget
    timer.current = setTimeout(() => {
      // A panel opened by click or keyboard stays open, and so does one holding focus.
      if (via.current !== 'hover' || column.contains(document.activeElement)) return
      setOpenId(null)
    }, CLOSE_DELAY)
  }
  // Tabbing out of a column closes its panel.
  const onBlur = (id: string, e: React.FocusEvent<HTMLLIElement>) => {
    // A null relatedTarget is a click elsewhere (handled by the outside-pointerdown listener) or a window blur.
    if (!e.relatedTarget) return
    if (openId === id && !e.currentTarget.contains(e.relatedTarget as Node | null)) close()
  }
  useEffect(() => clearTimer, [])

  return (
    <nav aria-label="Main" className="site-header__nav" ref={navRef}>
      <ul className="mm-list">
        {menu.columns.map((col) => {
          const open = openId === col.id
          return (
            <li
              key={col.id}
              className="mm-item"
              data-open={open || undefined}
              onPointerEnter={(e) => col.kind !== 'page' && onEnter(col.id, e)}
              onPointerLeave={onLeave}
              onBlur={(e) => onBlur(col.id, e)}
            >
              {col.kind === 'menu' ? (
                <button
                  type="button" className="mm-trigger" data-mm-trigger={col.id}
                  aria-expanded={open} aria-controls={`mm-${col.id}`}
                  onClick={(e) => toggle(col.id, e)}
                >
                  {col.label}
                  <Icon name="chevron" className="mm-chevron" />
                </button>
              ) : (
                <>
                  <MenuLink
                    item={{ href: col.href!, external: !!col.external, newTab: false }}
                    className="mm-link"
                    current={isCurrentPath(col.href!, !!col.external, path)}
                  >
                    {col.label}
                  </MenuLink>
                  {col.kind === 'page+menu' ? (
                    <button
                      type="button" className="mm-trigger mm-trigger--chevron" data-mm-trigger={col.id}
                      aria-label={`Show ${col.label} menu`} aria-expanded={open} aria-controls={`mm-${col.id}`}
                      onClick={(e) => toggle(col.id, e)}
                    >
                      <Icon name="chevron" className="mm-chevron" />
                    </button>
                  ) : null}
                </>
              )}
              {col.kind !== 'page' ? <Panel col={col} open={open} path={path} onNavigate={close} /> : null}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function Panel({ col, open, path, onNavigate }: { col: MenuColumn; open: boolean; path: string; onNavigate: () => void }) {
  const link = (i: MenuItem, n: number) => (
    <li key={`${i.label}-${i.href}-${n}`}>
      <MenuLink item={i} className="megamenu__link" current={isCurrentPath(i.href, i.external, path)} onClick={onNavigate}>
        {i.label}
      </MenuLink>
    </li>
  )
  return (
    <div id={`mm-${col.id}`} className="megamenu" hidden={!open}>
      <div className="megamenu__inner">
        {col.overview ? (
          <MenuLink item={col.overview} className="megamenu__overview" current={isCurrentPath(col.overview.href, col.overview.external, path)} onClick={onNavigate}>
            {col.overview.label} <span aria-hidden="true">→</span>
          </MenuLink>
        ) : null}
        <div className="megamenu__grid">
          {col.loose.length ? (
            <ul className="megamenu__col" aria-label={col.label}>{col.loose.map(link)}</ul>
          ) : null}
          {col.groups.map((g) => {
            const more = !!col.href && g.items.length > GROUP_LIMIT
            return (
              <div key={g.title} className="megamenu__group">
                <p className="megamenu__heading">{g.title}</p>
                <ul className="megamenu__col" aria-label={g.title}>
                  {(more ? g.items.slice(0, GROUP_LIMIT) : g.items).map(link)}
                  {more && col.href ? (
                    <li>
                      <MenuLink item={{ href: col.href, external: !!col.external, newTab: false }} className="megamenu__link megamenu__more" onClick={onNavigate}>
                        More…
                      </MenuLink>
                    </li>
                  ) : null}
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
