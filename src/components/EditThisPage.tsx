'use client'

import { useEffect, useState } from 'react'
import { hasRole } from '@/access/roles'
import { editorHref } from '@/lib/staff/editorNav'
import './editThisPage.css'

// Rendered on cached public pages, so the signed-in check happens here in the browser, never on the server.
export function EditThisPage(props: { pageId: number | string } | { showId: number | string }) {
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
  const href = 'showId' in props ? editorHref({ kind: 'show', id: Number(props.showId) }, 'public') : editorHref({ kind: 'page', id: Number(props.pageId) }, 'public')
  return (
    <a className="edit-this-page" href={href}>
      Edit page
    </a>
  )
}
