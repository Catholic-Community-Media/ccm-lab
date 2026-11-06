'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])'

/**
 * Full-screen sheet dialog behavior: focus moves to `initialFocus` on open, Tab/Shift+Tab cycle inside,
 * Esc closes, focus returns to the opener, and the page behind doesn't scroll.
 */
export function useSheetDialog<T extends HTMLElement = HTMLButtonElement>() {
  const [open, setOpen] = useState(false)
  const opener = useRef<T>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const initialFocus = useRef<HTMLButtonElement>(null)

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    initialFocus.current?.focus()
    const openerEl = opener.current

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
        return
      }
      if (e.key !== 'Tab' || !sheet.current) return
      // Move focus ourselves on every Tab: Safari skips links by default, which would let focus leave the sheet.
      const items = Array.from(sheet.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (!items.length) return
      e.preventDefault()
      const i = items.indexOf(document.activeElement as HTMLElement)
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i === -1 || i === items.length - 1 ? 0 : i + 1
      items[next].focus()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      openerEl?.focus()
    }
  }, [open])

  return { open, setOpen, close, opener, sheet, initialFocus }
}
