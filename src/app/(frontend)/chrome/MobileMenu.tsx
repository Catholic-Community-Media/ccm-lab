'use client'

import { usePathname } from 'next/navigation'
import { useId, useState } from 'react'
import { createPortal } from 'react-dom'
import type { SiteChrome } from '@/lib/siteChromeModel'
import { useSheetDialog } from '@/lib/useSheetDialog'
import type { MenuColumn, PublicMenu } from '@/lib/site/publicMenu'
import { ChromeLink } from './ChromeLink'
import { MenuLink, isCurrentPath } from './MenuLink'
import { Icon } from '@/components/icons'

export function MobileMenu({ chrome, menu }: { chrome: SiteChrome; menu: PublicMenu }) {
  const { open, setOpen, close, opener, sheet, initialFocus } = useSheetDialog()
  const headingId = useId()
  const { listen, watch, give } = chrome.quick

  return (
    <>
      <button
        ref={opener}
        type="button"
        className="menu-btn"
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="menu" />
      </button>
      {/* Portal to <body>: the sticky header is its own stacking context, which would trap the sheet under the player bar. */}
      {open
        ? createPortal(
            <div
              ref={sheet}
              className="sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby={headingId}
            >
              <div className="sheet__top">
                <h2 id={headingId}>Menu</h2>
                <button
                  ref={initialFocus}
                  type="button"
                  className="btn sheet__close"
                  onClick={close}
                >
                  <Icon name="close" />
                  Close
                </button>
              </div>
              {menu.quickLinks.length ? (
                <nav aria-label="Quick links">
                  <ul className="sheet__pills">
                    {menu.quickLinks.map((i, n) => (
                      <li key={`${i.label}-${i.href}-${n}`}>
                        <MenuLink item={i} className="sheet__pill" onClick={close}>{i.label}</MenuLink>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}
              <SheetNav columns={menu.columns} give={sheetGive(menu, give)} onNavigate={close} />
              <div className="sheet__quick">
                <ChromeLink link={listen} className="sheet__q sheet__q--listen" onClick={close} noExtIcon>
                  <Icon name="play" />
                  {listen.label}
                </ChromeLink>
                <ChromeLink link={watch} className="sheet__q sheet__q--watch" onClick={close} noExtIcon>
                  <Icon name="tv" />
                  {watch.label}
                </ChromeLink>
                <ChromeLink link={give} className="sheet__q sheet__q--give" onClick={close} noExtIcon>
                  <Icon name="heart" />
                  {give.label}
                </ChromeLink>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}

/** The Give button's other ways to give (Give itself is the big button below), as one more accordion row. */
function sheetGive(menu: PublicMenu, give: SiteChrome['quick']['give']): MenuColumn | null {
  const items = menu.give.items.filter((i) => i.href !== give.href)
  if (!items.length) return null
  return { id: 'give', label: 'Ways to Give', kind: 'menu', loose: items, groups: [] }
}

const columnHasPath = (c: MenuColumn, path: string) =>
  (c.href ? isCurrentPath(c.href, !!c.external, path) : false) ||
  [...c.loose, ...c.groups.flatMap((g) => g.items)].some((i) => isCurrentPath(i.href, i.external, path))

/** Accordion rows; only one column is expanded at a time and the current page's column starts expanded. */
function SheetNav({ columns: barColumns, give, onNavigate }: { columns: MenuColumn[]; give: MenuColumn | null; onNavigate: () => void }) {
  const columns = give ? [...barColumns, give] : barColumns
  const path = usePathname()
  const uid = useId()
  const [expanded, setExpanded] = useState<string | null>(() => columns.find((c) => c.kind !== 'page' && columnHasPath(c, path))?.id ?? null)
  const toggle = (id: string) => setExpanded((cur) => (cur === id ? null : id))

  return (
    <nav className="sheet__nav" aria-label="All pages">
      <ul>
        {columns.map((col) => {
          const open = expanded === col.id
          const panelId = `${uid}-${col.id}`
          return (
            <li key={col.id} className="sheet__row">
              <div className="sheet__rowhead">
                {col.kind === 'menu' ? (
                  <button type="button" className="sheet__rowbtn" aria-expanded={open} aria-controls={panelId} onClick={() => toggle(col.id)}>
                    {col.label}
                    <Icon name="chevron" className="sheet__chev" />
                  </button>
                ) : (
                  <>
                    <MenuLink
                      item={{ href: col.href!, external: !!col.external, newTab: false }}
                      className="sheet__rowlink"
                      current={isCurrentPath(col.href!, !!col.external, path)}
                      onClick={onNavigate}
                    >
                      {col.label}
                    </MenuLink>
                    {col.kind === 'page+menu' ? (
                      <button
                        type="button" className="sheet__chevbtn" aria-label={`Show ${col.label} menu`}
                        aria-expanded={open} aria-controls={panelId} onClick={() => toggle(col.id)}
                      >
                        <Icon name="chevron" className="sheet__chev" />
                      </button>
                    ) : null}
                  </>
                )}
              </div>
              {col.kind !== 'page' ? (
                <div id={panelId} className="sheet__panel" hidden={!open}>
                  {col.overview ? (
                    <MenuLink item={col.overview} className="sheet__sub sheet__sub--overview" onClick={onNavigate}>
                      {col.overview.label} <span aria-hidden="true">→</span>
                    </MenuLink>
                  ) : null}
                  {col.loose.length ? (
                    <ul aria-label={col.label}>
                      {col.loose.map((i, n) => (
                        <li key={`${i.label}-${i.href}-${n}`}>
                          <MenuLink item={i} className="sheet__sub" current={isCurrentPath(i.href, i.external, path)} onClick={onNavigate}>{i.label}</MenuLink>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {col.groups.map((g) => (
                    <div key={g.title}>
                      <p className="sheet__heading">{g.title}</p>
                      <ul aria-label={g.title}>
                        {g.items.map((i, n) => (
                          <li key={`${i.label}-${i.href}-${n}`}>
                            <MenuLink item={i} className="sheet__sub" current={isCurrentPath(i.href, i.external, path)} onClick={onNavigate}>{i.label}</MenuLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
