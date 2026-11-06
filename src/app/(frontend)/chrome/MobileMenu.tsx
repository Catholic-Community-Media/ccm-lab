'use client'

import { useId } from 'react'
import { createPortal } from 'react-dom'
import type { SiteChrome } from '@/lib/siteChromeModel'
import { useSheetDialog } from '@/lib/useSheetDialog'
import { ChromeLink } from './ChromeLink'
import { Icon } from '@/components/icons'

export function MobileMenu({ chrome }: { chrome: SiteChrome }) {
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
              <nav className="sheet__nav" aria-label="All pages">
                {chrome.primary.map((l) => (
                  <ChromeLink key={`${l.label}-${l.href}`} link={l} onClick={close} />
                ))}
              </nav>
              <div className="sheet__quick">
                <ChromeLink link={listen} className="sheet__q sheet__q--listen" onClick={close}>
                  <Icon name="play" />
                  {listen.label}
                </ChromeLink>
                <ChromeLink link={watch} className="sheet__q sheet__q--watch" onClick={close}>
                  <Icon name="tv" />
                  {watch.label}
                </ChromeLink>
                <ChromeLink link={give} className="sheet__q sheet__q--give" onClick={close}>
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
