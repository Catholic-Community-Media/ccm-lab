'use client'
import { useDocumentInfo, useFormFields, useFormModified } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

type FileDoc = { url?: string | null; mimeType?: string | null; filename?: string | null }

/** Under "Image or flyer sent with the submission": open it, or copy an image into Photos & files as the event image. */
export function UseImageButton() {
  const { id } = useDocumentInfo()
  const value = useFormFields(([fields]) => fields.submittedFile?.value) as number | { id: number } | null | undefined
  const fileId = value && typeof value === 'object' ? value.id : value
  const modified = useFormModified()
  const [file, setFile] = useState<FileDoc | null>(null)
  const [state, setState] = useState<{ busy: boolean; message?: string; error?: string }>({ busy: false })
  useEffect(() => {
    if (!fileId) return
    let live = true
    fetch(`/api/eventFiles/${fileId}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: FileDoc | null) => { if (live) setFile(d) })
      .catch(() => {})
    return () => { live = false }
  }, [fileId])
  if (!id || !fileId) return null
  async function use() {
    setState({ busy: true })
    try {
      const res = await fetch('/api/event-calendar/use-image', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) })
      const body = (await res.json().catch(() => ({}))) as { mediaId?: number; error?: string }
      if (res.ok && body.mediaId) {
        setState({ busy: false, message: 'Copied to Photos & files and set as the event image. Reloading…' })
        setTimeout(() => window.location.reload(), 1200)
      } else setState({ busy: false, error: body.error ?? `Couldn’t copy it (HTTP ${res.status}).` })
    } catch (err) { setState({ busy: false, error: (err as Error).message || 'Couldn’t copy it.' }) }
  }
  const isImage = !!file?.mimeType?.startsWith('image/')
  return (
    <div style={{ margin: '0.5rem 0 1rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
      {file?.url ? <a href={file.url} target="_blank" rel="noopener noreferrer" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', fontWeight: 700 }}>Open the submitted file</a> : null}
      {isImage ? (
        <button type="button" className="btn btn--style-secondary btn--size-small" style={{ minHeight: 44, minWidth: 44 }} onClick={use} disabled={state.busy || modified}>
          {state.busy ? 'Copying…' : 'Use this image'}
        </button>
      ) : null}
      {isImage && modified ? <span>Save first.</span> : null}
      {state.message ? <p role="status" style={{ margin: 0 }}>{state.message}</p> : null}
      {state.error ? <p role="alert" style={{ margin: 0, color: '#d13239' }}>{state.error}</p> : null}
    </div>
  )
}
