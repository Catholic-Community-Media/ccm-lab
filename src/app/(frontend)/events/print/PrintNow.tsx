'use client'
import { useEffect } from 'react'

/** Opens the print dialog once the page is up, and keeps a Print button for the second try. */
export function PrintNow() {
  useEffect(() => {
    const t = window.setTimeout(() => window.print(), 300)
    return () => window.clearTimeout(t)
  }, [])
  return <button type="button" className="btn btn--brand evprint__btn" onClick={() => window.print()}>Print</button>
}
