'use client'
import { useDocumentInfo, useFormFields, useFormModified } from '@payloadcms/ui'
import { useState } from 'react'

export function EwtnFillButton() {
  const { id } = useDocumentInfo()
  const slug = useFormFields(([fields]) => fields.ewtnSlug?.value) as string | undefined
  const modified = useFormModified()
  const [state, setState] = useState<{ busy: boolean; message?: string; error?: string }>({ busy: false })
  async function run() {
    setState({ busy: true })
    try {
      const res = await fetch(`/api/shows/${id}/ewtn-fill`, { method: 'POST', credentials: 'include' })
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; filled?: string[]; error?: string }
      if (res.ok && body.ok) {
        setState({ busy: false, message: `Filled: ${(body.filled ?? []).join(', ')}. Reloading…` })
        setTimeout(() => window.location.reload(), 1200)
      } else {
        setState({ busy: false, error: body.error ?? `Fill failed (HTTP ${res.status})` })
      }
    } catch (err) {
      setState({ busy: false, error: (err as Error).message || 'Fill failed' })
    }
  }
  if (!id) return null
  if (!slug) return <p style={{ margin: '0.5rem 0' }}>Save the show with its EWTN slug first, then you can fill it from EWTN.</p>
  return (
    <div style={{ margin: '0.5rem 0' }}>
      <button type="button" className="btn btn--style-secondary btn--size-small" style={{ minHeight: 44, minWidth: 44 }} onClick={run} disabled={state.busy || modified}>
        {state.busy ? 'Filling…' : 'Fill from EWTN'}
      </button>
      {modified ? <p style={{ margin: '0.25rem 0' }}>Save first, then Fill from EWTN</p> : null}
      <p style={{ margin: '0.25rem 0' }}>Fills only empty fields; never overwrites your text.</p>
      {state.message ? <p role="status">{state.message}</p> : null}
      {state.error ? <p role="alert" style={{ color: '#d13239' }}>{state.error}</p> : null}
    </div>
  )
}
