'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'

export type Selection = { start: string; end: string; allDay: boolean }

/** Drag on empty time (or pick days) → title + kind → a draft, then straight to its edit page. */
export function QuickCreate({ selection, onClose }: { selection: Selection; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setBusy(true); setError('')
    try {
      const res = await fetch('/api/event-calendar/quick', {
        method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: String(fd.get('title') ?? ''), kind: fd.get('kind'), ...selection }),
      })
      const body = (await res.json().catch(() => ({}))) as { id?: number; error?: string }
      if (res.ok && body.id) { window.location.href = `/admin/collections/events/${body.id}`; return }
      setError(body.error ?? 'Couldn’t create it. Try again.')
    } catch { setError('Couldn’t create it. Try again.') }
    setBusy(false)
  }
  return (
    <dialog ref={ref} className="ea-dialog" aria-labelledby="ea-quick-title" onCancel={(e) => { e.preventDefault(); onClose() }}>
      <form onSubmit={submit}>
        <h2 id="ea-quick-title">New event</h2>
        <label className="ea-field">Title<input name="title" required maxLength={150} autoFocus /></label>
        <fieldset className="ea-field ea-kind">
          <legend>Kind</legend>
          <label><input type="radio" name="kind" value="ccm" /> CCM event</label>
          <label><input type="radio" name="kind" value="community" defaultChecked /> Community</label>
        </fieldset>
        {error ? <p role="alert" className="ea-error">{error}</p> : null}
        <div className="ea-dialog__choices">
          <button type="submit" className="ea-btn ea-btn--primary" disabled={busy}>{busy ? 'Creating…' : 'Create and edit'}</button>
          <button type="button" className="ea-btn ea-btn--ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </dialog>
  )
}
