'use client'

import { useEffect, useState } from 'react'
import { hasRole } from '@/access/roles'
import './editThisPage.css'

// Rendered on cached public pages, so the signed-in check happens here in the browser, never on the server.
export function EditThisPage({ pageId, showId }: { pageId?: number | string; showId?: number | string }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), 5000)
    fetch('/api/users/me', { credentials: 'include', signal: ctl.signal, headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { user?: { role?: string | null } | null } | null) => setShow(hasRole(body?.user, 'admin', 'editor')))
      .catch(() => {})
      .finally(() => clearTimeout(timer))
    return () => { ctl.abort(); clearTimeout(timer) }
  }, [])
  if (!show) return null
  return (
    <a className="edit-this-page" href={showId !== undefined ? `/admin/page-editor?show=${showId}` : `/admin/page-editor?page=${pageId}`}>
      Edit this page
    </a>
  )
}
