'use client'
import { useEffect, useState } from 'react'
import { hasRole } from '@/access/roles'
import { EVENT_STAFF } from '@/lib/events/types'
import '../editThisPage.css'

// Public event pages are cached, so the signed-in check happens in the browser. One /api/users/me call per page, however many rows ask.
let staffCheck: Promise<boolean> | null = null
function isEventStaff(): Promise<boolean> {
  staffCheck ??= fetch('/api/users/me', { credentials: 'include', headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((body: { user?: { role?: string | null } | null } | null) => hasRole(body?.user, ...EVENT_STAFF))
    .catch(() => false)
  return staffCheck
}

/** "Edit" for signed-in events staff: a small link in list rows, or the floating button on an event page. */
export function EventEditLink({ id, variant = 'row' }: { id: number; variant?: 'row' | 'float' }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    let live = true
    void isEventStaff().then((ok) => { if (live) setShow(ok) })
    return () => { live = false }
  }, [])
  if (!show) return null
  const href = `/admin/collections/events/${id}`
  return variant === 'float'
    ? <a className="edit-this-page" href={href}>Edit event</a>
    : <a className="evedit" href={href}>Edit</a>
}
