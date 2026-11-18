'use client'
import { useEffect, useRef } from 'react'
import type { MoveMode } from '@/lib/events/types'

/** "Change / Delete a repeating event": This event · This and following events · All events · Cancel. Esc = Cancel. */
export function RepeatDialog({ title, onChoose, onCancel }: { title: string; onChoose: (m: MoveMode) => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    first.current?.focus()
  }, [])
  return (
    <dialog ref={ref} className="ea-dialog" aria-labelledby="ea-repeat-title" onCancel={(e) => { e.preventDefault(); onCancel() }}>
      <h2 id="ea-repeat-title">{title}</h2>
      <div className="ea-dialog__choices">
        <button ref={first} type="button" className="ea-btn ea-btn--primary" onClick={() => onChoose('this')}>This event</button>
        <button type="button" className="ea-btn" onClick={() => onChoose('following')}>This and following events</button>
        <button type="button" className="ea-btn" onClick={() => onChoose('all')}>All events</button>
        <button type="button" className="ea-btn ea-btn--ghost" onClick={onCancel}>Cancel</button>
      </div>
    </dialog>
  )
}

/** Clicking a repeating event: edit the whole series or delete some of it. */
export function SeriesMenu({ title, onEdit, onDelete, onCancel }: { title: string; onEdit: () => void; onDelete: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    first.current?.focus()
  }, [])
  return (
    <dialog ref={ref} className="ea-dialog" aria-labelledby="ea-series-title" onCancel={(e) => { e.preventDefault(); onCancel() }}>
      <h2 id="ea-series-title">{title}</h2>
      <p>This event repeats.</p>
      <div className="ea-dialog__choices">
        <button ref={first} type="button" className="ea-btn ea-btn--primary" onClick={onEdit}>Edit the series</button>
        <button type="button" className="ea-btn ea-btn--danger" onClick={onDelete}>Delete…</button>
        <button type="button" className="ea-btn ea-btn--ghost" onClick={onCancel}>Cancel</button>
      </div>
    </dialog>
  )
}
