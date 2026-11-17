'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FieldShell } from './FieldShell'
import type { MediaPick } from './fields'

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024
type Kind = 'image' | 'pdf'
type Doc = MediaPick & { sizes?: { thumb?: { url?: string | null } } }

const toPick = (d: Doc): MediaPick => ({ id: d.id, url: d.url, alt: d.alt ?? '', width: d.width, height: d.height, filename: d.filename, mimeType: d.mimeType })

/** Why a chosen file can't be uploaded, in plain words; null when it is fine. */
export function fileProblem(kind: Kind, file: { type: string; size: number }): string | null {
  if (kind === 'image' ? !file.type.startsWith('image/') : file.type !== 'application/pdf') return kind === 'image' ? 'Choose an image file (JPG, PNG, GIF or WebP).' : 'Choose a PDF file.'
  if (file.size > MAX_UPLOAD_BYTES) return 'That file is larger than 15 MB. Make it smaller and try again.'
  return null
}

export function MediaFieldControl({ kind, label, value, onChange, readOnly, id }: { kind: Kind; label?: string; value: MediaPick | null | undefined; onChange: (v: MediaPick | null) => void; readOnly?: boolean; id?: string }) {
  const [mode, setMode] = useState<'library' | 'upload' | null>(null)
  const noun = kind === 'image' ? 'image' : 'PDF'
  return (
    <FieldShell label={label} id={id}>{() => (
    <div className="pe-mediafield">
      {value?.url ? (
        <div className="pe-mediafield__current">
          {kind === 'image' && value.mimeType?.startsWith('image/') ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={value.url} alt="" /> : null}
          <span className="pe-mediafield__name">{value.filename}</span>
          {!readOnly ? <button type="button" className="pe-btn" onClick={() => onChange(null)}>Remove<span className="pe-sr"> {noun}</span></button> : null}
        </div>
      ) : <p className="pe-mediafield__empty">No {noun} chosen</p>}
      {!readOnly ? (
        <div className="pe-mediafield__actions">
          <button type="button" className="pe-btn" onClick={() => setMode('library')}>Choose from library</button>
          <button type="button" className="pe-btn" onClick={() => setMode('upload')}>Upload new</button>
        </div>
      ) : null}
      {mode ? <MediaDialog kind={kind} mode={mode} onClose={() => setMode(null)} onPick={(m) => { onChange(m); setMode(null) }} /> : null}
    </div>
    )}</FieldShell>
  )
}

function MediaDialog({ kind, mode, onClose, onPick }: { kind: Kind; mode: 'library' | 'upload'; onClose: () => void; onPick: (m: MediaPick) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const uid = useId()
  useEffect(() => { ref.current?.showModal() }, [])
  return createPortal(
    <dialog ref={ref} className="pe-dialog pe-media" aria-label={mode === 'library' ? `Choose ${kind === 'image' ? 'an image' : 'a PDF'}` : `Upload ${kind === 'image' ? 'an image' : 'a PDF'}`} onClose={onClose}>
      {mode === 'library' ? <Library kind={kind} onPick={onPick} uid={uid} /> : <Upload kind={kind} onPick={onPick} uid={uid} />}
      <div className="pe-media__foot"><button type="button" className="pe-btn" onClick={() => ref.current?.close()}>Cancel</button></div>
    </dialog>,
    document.body,
  )
}

function Library({ kind, onPick, uid }: { kind: Kind; onPick: (m: MediaPick) => void; uid: string }) {
  const [query, setQuery] = useState('')
  const [docs, setDocs] = useState<Doc[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    const t = setTimeout(() => {
      const p = new URLSearchParams({ limit: '40', depth: '0', sort: '-createdAt' })
      p.set('where[mimeType][like]', kind === 'image' ? 'image/' : 'application/pdf')
      if (query) p.set('where[filename][like]', query)
      fetch(`/api/media?${p}`, { credentials: 'include' })
        .then(async (r) => { if (!r.ok) throw new Error(); return (await r.json()) as { docs?: Doc[] } })
        .then((b) => { if (live) { setDocs(b.docs ?? []); setError(null) } })
        .catch(() => live && setError('Couldn’t load the library. Try again.'))
    }, query ? 250 : 0)
    return () => { live = false; clearTimeout(t) }
  }, [kind, query])
  return (
    <>
      <h2>{kind === 'image' ? 'Choose an image' : 'Choose a PDF'}</h2>
      <label htmlFor={`${uid}-q`} className="pe-media__label">Search by file name</label>
      <input id={`${uid}-q`} type="search" className="pe-media__input" value={query} onChange={(e) => setQuery(e.target.value)} />
      {error ? <p role="alert" className="pe-msg pe-msg--error">{error}</p> : null}
      {!docs && !error ? <p>Loading…</p> : null}
      {docs && docs.length === 0 ? <p>Nothing found. Use “Upload new” to add one.</p> : null}
      <ul className="pe-media__list">
        {docs?.map((d) => (
          <li key={d.id}>
            <button type="button" className="pe-media__item" onClick={() => onPick(toPick(d))}>
              {kind === 'image' ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={d.sizes?.thumb?.url || d.url} alt="" loading="lazy" /> : <span className="pe-media__pdf" aria-hidden="true">PDF</span>}
              <span>{d.filename}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

function Upload({ kind, onPick, uid }: { kind: Kind; onPick: (m: MediaPick) => void; uid: string }) {
  const [file, setFile] = useState<File | null>(null)
  const [alt, setAlt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const needAlt = kind === 'image'
  const ready = !!file && (!needAlt || alt.trim().length > 0) && !busy
  async function submit() {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      const body = new FormData()
      body.append('file', file)
      // PDFs have no visible alt; Payload requires one, so the file name stands in.
      body.append('_payload', JSON.stringify({ alt: needAlt ? alt.trim() : file.name }))
      const res = await fetch('/api/media', { method: 'POST', body, credentials: 'include' })
      const json = (await res.json().catch(() => ({}))) as { doc?: Doc; errors?: { message?: string }[]; message?: string }
      if (!res.ok || !json.doc) throw new Error(json.errors?.[0]?.message || json.message || `the server said ${res.status}`)
      onPick(toPick(json.doc))
    } catch (e) {
      setError(`Couldn’t upload: ${e instanceof Error ? e.message : 'something went wrong'}`)
      setBusy(false)
    }
  }
  return (
    <>
      <h2>{kind === 'image' ? 'Upload an image' : 'Upload a PDF'}</h2>
      <label htmlFor={`${uid}-f`} className="pe-media__label">{kind === 'image' ? 'Image file (up to 15 MB)' : 'PDF file (up to 15 MB)'}</label>
      <input
        id={`${uid}-f`} type="file" accept={kind === 'image' ? 'image/*' : 'application/pdf'} className="pe-media__input"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null
          const problem = f ? fileProblem(kind, f) : null
          setFile(problem ? null : f)
          setError(problem)
        }}
      />
      {needAlt ? (
        <>
          <label htmlFor={`${uid}-a`} className="pe-media__label">Alt text <span aria-hidden="true">(required)</span></label>
          <input id={`${uid}-a`} type="text" className="pe-media__input" value={alt} onChange={(e) => setAlt(e.target.value)} required aria-describedby={`${uid}-ah`} />
          <p id={`${uid}-ah`} className="pe-media__hint">Describe the image for people who can’t see it.</p>
        </>
      ) : null}
      {error ? <p role="alert" className="pe-msg pe-msg--error">{error}</p> : null}
      <button type="button" className="pe-btn pe-btn--primary" disabled={!ready} onClick={submit}>{busy ? 'Uploading…' : 'Upload'}</button>
    </>
  )
}
