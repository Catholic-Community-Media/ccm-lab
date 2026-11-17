'use client'
import { useEffect, useState } from 'react'
import type { RefKind } from '@/lib/site/menuTree'
import type { BoardItem } from '@/lib/site/queries'
import { editorHref } from '@/lib/staff/editorNav'
import { COLLECTION, deleteDoc, loadDoc, pageIsPublished, patchDoc, type Doc } from './boardApi'
import { docToForm, formToPatch, type Form } from './drawerForm'
import { DrawerFields } from './DrawerFields'
import { Modal } from './Modal'
import { QrDownload } from '../QrDownload'

export type DrawerProps = {
  item: BoardItem
  placed: boolean
  onClose: () => void
  onSaved: (item: BoardItem) => void
  onRemove: () => void
  onDeleted: () => void
}

const infoFrom = (kind: RefKind, doc: Doc, prev: BoardItem): BoardItem => {
  const label = kind === 'link' ? doc.label : doc.menuLabel
  const href = kind === 'page' ? `/${doc.url ?? ''}` : kind === 'link' ? doc.href : doc.route
  return { ...prev, label: label ?? prev.label, href: href ?? prev.href, state: doc.state ?? prev.state, secure: kind === 'page' ? doc.kind === 'secure' : prev.secure }
}

export function CardDrawer({ item, placed, onClose, onSaved, onRemove, onDeleted }: DrawerProps) {
  const [doc, setDoc] = useState<Doc | null>(null)
  const [form, setForm] = useState<Form | null>(null)
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirming, setConfirming] = useState(false)
  // A published page whose latest version is a draft (e.g. an editor autosave): settings saves land in that draft.
  const [draftOverPublished, setDraftOverPublished] = useState(false)

  useEffect(() => {
    let alive = true
    loadDoc(item.kind, item.id)
      .then((d) => {
        if (!alive) return
        setDoc(d)
        setForm(docToForm(d))
        if (item.kind === 'page' && d._status === 'draft') {
          pageIsPublished(item.id).then((p) => alive && setDraftOverPublished(p)).catch(() => {})
        }
      })
      .catch((e: Error) => alive && setStatus({ kind: 'error', text: `Couldn’t load the settings: ${e.message}` }))
    return () => {
      alive = false
    }
  }, [item.kind, item.id])

  const secure = item.kind === 'page' && (doc?.kind === 'secure' || item.secure === true)
  const editHref = `/admin/collections/${COLLECTION[item.kind]}/${item.id}`

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!form || !doc) return
    setSaving(true)
    setStatus(null)
    try {
      const res = await patchDoc(item.kind, item.id, formToPatch(item.kind, form, secure), doc._status)
      setDoc(res.doc)
      setForm(docToForm(res.doc))
      onSaved(infoFrom(item.kind, res.doc, item))
      setStatus({ kind: 'ok', text: 'Saved.' })
    } catch (err) {
      setStatus({ kind: 'error', text: `Couldn’t save: ${err instanceof Error ? err.message : 'unknown error'}` })
    }
    setSaving(false)
  }

  async function remove() {
    try {
      await deleteDoc(item.kind, item.id)
      onDeleted()
    } catch (err) {
      setConfirming(false)
      setStatus({ kind: 'error', text: `Couldn’t delete: ${err instanceof Error ? err.message : 'unknown error'}` })
    }
  }

  return (
    <Modal label={item.label || 'Item settings'} variant="drawer" onClose={onClose}>
      <form className="form" onSubmit={save}>
        <div className="drawer__head">
          <h2>{item.label}</h2>
          <span className={`pill pill--${item.state}`}>{{ inMenu: 'In menu', hidden: 'Hidden', off: 'Off' }[item.state]}</span>
          <button type="button" className="icon-btn" aria-label="Close settings" onClick={onClose}>✕</button>
        </div>
        {item.kind === 'page' && doc?._status === 'draft' ? (
          draftOverPublished ? (
            <p className="hint" role="note">This page has unpublished content changes. Menu and settings changes go live when you publish it in the page editor.</p>
          ) : (
            <p className="hint" role="note">This page has unpublished changes — publish them in <a href={editHref}>Edit full settings</a> to make them live.</p>
          )
        ) : null}
        {form ? <DrawerFields kind={item.kind} secure={secure} form={form} set={(p) => setForm({ ...form, ...p })} editHref={editHref} /> : status ? null : <p className="hint">Loading…</p>}
        {status ? <p role={status.kind === 'error' ? 'alert' : 'status'} className={status.kind === 'error' ? 'form__error' : 'form__ok'}>{status.text}</p> : null}
        <div className="form__actions">
          <button type="submit" className="btn btn--primary" disabled={!form || saving}>{saving ? 'Saving…' : 'Save'}</button>
          <a className="btn btn--ghost" href={item.href} target="_blank" rel="noreferrer">Open page</a>
          {item.kind === 'page' ? <a className="btn btn--ghost" href={editorHref({ kind: 'page', id: Number(item.id) }, 'board')}>Edit page</a> : null}
          <a className="btn btn--ghost" href={editHref}>Edit full settings</a>
          {item.kind !== 'link' ? <QrDownload path={item.kind === 'page' && doc?.url ? `/${doc.url}` : item.href} /> : null}
          {placed ? <button type="button" className="btn btn--ghost" onClick={onRemove}>Remove from menu</button> : null}
          {item.kind !== 'system' && !confirming ? <button type="button" className="btn btn--danger" onClick={() => setConfirming(true)}>Delete</button> : null}
        </div>
        {confirming ? (
          <div className="confirm" role="group" aria-label="Confirm delete">
            <p>Delete “{item.label}”? This can’t be undone.</p>
            <button type="button" className="btn btn--danger" onClick={remove}>Yes, delete</button>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        ) : null}
      </form>
    </Modal>
  )
}
