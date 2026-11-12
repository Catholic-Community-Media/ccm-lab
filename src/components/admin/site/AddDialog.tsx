'use client'
import { useState } from 'react'
import type { Place } from '@/lib/site/boardOps'
import { slugifyUrl } from '@/lib/site/paths'
import { createCard, type CreatedCard } from './boardApi'
import { Modal } from './Modal'

export type AddRequest = { kind: 'page' | 'secure' | 'link' | 'group'; place: Place | null; columnId?: string; index?: number }
export type AddResult =
  | { type: 'card'; created: CreatedCard; kind: 'page' | 'secure' | 'link'; place: Place | null }
  | { type: 'group'; title: string; columnId: string; index?: number }

const TITLES = { page: 'Add page', secure: 'Add secure page', link: 'Add link', group: 'Add group' } as const

/** Turns the "Put it" choice into a place; the end of a column's loose list, Quick Links, or no place (the tray). */
function placeFor(choice: string): Place | null {
  if (choice === 'quick') return { area: 'quick', index: 9999 }
  if (choice.startsWith('col:')) return { area: 'column', columnId: choice.slice(4), zone: 'loose', index: 9999 }
  return null
}

export function AddDialog({ request, columns, onClose, onDone }: { request: AddRequest; columns: { id: string; label: string }[]; onClose: () => void; onDone: (r: AddResult) => void }) {
  const { kind } = request
  const [name, setName] = useState('')
  const [url, setUrl] = useState<string | null>(null) // null = follow the name
  const [href, setHref] = useState('')
  const [where, setWhere] = useState(request.columnId ? `col:${request.columnId}` : 'tray')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isCard = kind !== 'group'
  const fixedPlace = request.place !== null

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (kind === 'group') {
      if (!name.trim()) return setError('Give the group a title')
      if (!where.startsWith('col:')) return setError('Choose a column for the group')
      return onDone({ type: 'group', title: name.trim(), columnId: where.slice(4), index: request.index })
    }
    setBusy(true)
    try {
      const created = await createCard(kind === 'link' ? { kind, label: name.trim(), href: href.trim() } : { kind, name: name.trim(), url: (url ?? slugifyUrl(name)).trim() })
      onDone({ type: 'card', created, kind, place: fixedPlace ? request.place : placeFor(where) })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setBusy(false)
    }
  }

  return (
    <Modal label={TITLES[kind]} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <h2>{TITLES[kind]}</h2>
        <label className="field"><span>{kind === 'link' ? 'Label' : kind === 'group' ? 'Group title' : 'Page name'}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
        </label>
        {kind === 'link' ? (
          <label className="field"><span>URL</span>
            <input value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://… or /page" required />
          </label>
        ) : null}
        {kind === 'page' || kind === 'secure' ? (
          <label className="field"><span>URL</span>
            <span className="field__prefix">/<input value={url ?? slugifyUrl(name)} onChange={(e) => setUrl(e.target.value)} /></span>
          </label>
        ) : null}
        {!fixedPlace ? (
          <label className="field"><span>{kind === 'group' ? 'In column' : 'Put it'}</span>
            <select value={where} onChange={(e) => setWhere(e.target.value)}>
              {isCard ? <option value="tray">Not on the menu</option> : null}
              {isCard ? <option value="quick">Quick Links</option> : null}
              {columns.map((c) => <option key={c.id} value={`col:${c.id}`}>{`Column ${c.label}`}</option>)}
            </select>
          </label>
        ) : null}
        {error ? <p role="alert" className="form__error">{error}</p> : null}
        <div className="form__actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Creating…' : 'Create'}</button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        </div>
        {kind !== 'group' && kind !== 'link' ? <p className="hint">New pages start Off. Open the card to turn it on.</p> : null}
      </form>
    </Modal>
  )
}
