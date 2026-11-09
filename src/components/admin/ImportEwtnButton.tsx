'use client'
import { useAuth } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { hasRole } from '@/access/roles'

/** `reloadAfter`: on the EWTN import page, reload so the read-only status fields show the new import. */
export function ImportEwtnButton({ reloadAfter = false }: { reloadAfter?: boolean }) {
  const router = useRouter()
  const { user } = useAuth()
  const [state, setState] = useState<{ busy: boolean; message?: string; error?: string }>({ busy: false })
  async function run() {
    setState({ busy: true })
    try {
      const res = await fetch('/api/schedule/import-ewtn', { method: 'POST', credentials: 'include' })
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; count?: number; error?: string }
      if (res.ok && body.ok) {
        setState({ busy: false, message: `Imported ${body.count ?? 0} programs` })
        if (reloadAfter) setTimeout(() => window.location.reload(), 1200)
        else router.refresh()
      } else {
        setState({ busy: false, error: body.error ?? `Import failed (HTTP ${res.status})` })
      }
    } catch (err) {
      setState({ busy: false, error: (err as Error).message || 'Import failed' })
    }
  }
  // The endpoint enforces this too; hide the button from roles that can't use it.
  if (!hasRole(user as never, 'admin', 'editor')) return null
  return (
    <div style={{ margin: '0.5rem 0' }}>
      <button type="button" className="btn btn--style-secondary btn--size-small" style={{ minHeight: 44, minWidth: 44 }} onClick={run} disabled={state.busy}>
        {state.busy ? 'Importing…' : 'Import EWTN now'}
      </button>
      {state.message ? <p role="status">{state.message}</p> : null}
      {state.error ? <p role="alert" style={{ color: '#d13239' }}>{state.error}</p> : null}
    </div>
  )
}
