'use client'
import { useEffect, useRef, useState } from 'react'
import { displayName } from '@/lib/prayer/displayName'
import { RANGES } from '@/lib/prayer/range'
import type { Intention, IntentionStatus } from '@/lib/prayer/types'
import './prayer.css'

type Query = { range: string; from: string; to: string }

const STATUS_LABEL: Record<IntentionStatus, string> = { new: 'New', approved: 'Approved', hidden: 'Hidden' }
const when = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
/** "Tue Nov 18, 6:05 AM" in Chicago time. */
const received = (iso: string) => when.format(new Date(iso)).replace(/^(\w+),/, '$1')

/** The query string that carries the range to the server view, the .xlsx download and the print page. */
function rangeParams(q: Query): URLSearchParams {
  const p = new URLSearchParams({ range: q.range })
  if (q.range === 'custom') {
    if (q.from) p.set('from', q.from)
    if (q.to) p.set('to', q.to)
  }
  return p
}

export function PrayerTable({ rows: initial, range, focusId }: { rows: Intention[]; range: Query; focusId: number | null }) {
  const [rows, setRows] = useState<Intention[]>(initial)
  const [q, setQ] = useState<Query>(range)
  const [busy, setBusy] = useState<number | 'all' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [doomed, setDoomed] = useState<Intention[]>([])
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [delError, setDelError] = useState<string | null>(null)
  const [mailTo, setMailTo] = useState<'list' | 'address'>('list')
  const [address, setAddress] = useState('')
  const [sending, setSending] = useState(false)
  const [mailMsg, setMailMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const delDlg = useRef<HTMLDialogElement>(null)
  const mailDlg = useRef<HTMLDialogElement>(null)
  const focused = useRef(false)
  const allBox = useRef<HTMLInputElement>(null)
  const pickedRows = rows.filter((r) => picked.has(r.id))
  const allPicked = rows.length > 0 && pickedRows.length === rows.length
  useEffect(() => { if (allBox.current) allBox.current.indeterminate = pickedRows.length > 0 && !allPicked }, [pickedRows.length, allPicked])
  const toggle = (id: number) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const toggleAll = () => setPicked(allPicked ? new Set() : new Set(rows.map((r) => r.id)))

  useEffect(() => {
    if (focusId == null || focused.current) return
    focused.current = true
    const row = document.querySelector<HTMLElement>(`[data-intention="${focusId}"]`)
    if (!row) return
    row.scrollIntoView({ block: 'center' })
    const btn = row.querySelector<HTMLElement>('[data-act="approve"]') ?? row.querySelector<HTMLElement>('button')
    btn?.focus()
  }, [focusId])

  // Full reload on purpose: the server view refetches the range.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  const go = (next: Query) => window.location.assign(`/admin/prayer?${rangeParams(next).toString()}`)
  const customReady = q.range !== 'custom' || !!q.from
  // Download, Print and Email use the range the list is showing, not dates still being edited.
  const params = rangeParams(range).toString()

  const patch = async (url: string, status: IntentionStatus) => {
    const r = await fetch(url, { method: 'PATCH', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status }) })
    if (!r.ok) throw new Error(String(r.status))
  }
  const setStatus = async (i: Intention, status: IntentionStatus) => {
    setBusy(i.id)
    setError(null)
    try {
      await patch(`/api/intentions/${i.id}`, status)
      setRows((rs) => rs.map((x) => (x.id === i.id ? { ...x, status } : x)))
    } catch {
      setError(`Couldn’t ${status === 'approved' ? 'approve' : 'hide'} ${displayName(i)}’s intention. Check your connection and try again.`)
    } finally {
      setBusy(null)
    }
  }
  const fresh = rows.filter((r) => r.status === 'new')
  const approveAll = async () => {
    const ids = fresh.map((r) => r.id)
    setBusy('all')
    setError(null)
    try {
      await patch(`/api/intentions?where${encodeURIComponent('[id][in]')}=${ids.join(',')}`, 'approved')
      setRows((rs) => rs.map((x) => (ids.includes(x.id) ? { ...x, status: 'approved' as const } : x)))
    } catch {
      setError('Couldn’t approve them all. Check your connection and try again.')
    } finally {
      setBusy(null)
    }
  }

  const askDelete = (list: Intention[]) => { setDelError(null); setDoomed(list); delDlg.current?.showModal() }
  const doDelete = async () => {
    if (!doomed.length) return
    const ids = doomed.map((d) => d.id)
    setBusy(ids.length === 1 ? ids[0] : 'all')
    setDelError(null)
    try {
      const url = ids.length === 1 ? `/api/intentions/${ids[0]}` : `/api/intentions?where${encodeURIComponent('[id][in]')}=${ids.join(',')}`
      const r = await fetch(url, { method: 'DELETE', credentials: 'include' })
      // Bulk deletes answer with the docs actually removed; keep any that weren't on screen.
      const j = (await r.json().catch(() => ({}))) as { docs?: { id: number }[] }
      const gone = new Set(ids.length === 1 ? (r.ok ? ids : []) : (j.docs ?? []).map((d) => d.id))
      setRows((rs) => rs.filter((x) => !gone.has(x.id)))
      setPicked((p) => new Set([...p].filter((id) => !gone.has(id))))
      if (gone.size < ids.length) throw new Error(String(r.status))
      delDlg.current?.close()
    } catch {
      setDelError(ids.length === 1 ? 'Couldn’t delete. Check your connection and try again.' : 'Couldn’t delete them all. Check your connection and try again.')
    } finally {
      setBusy(null)
    }
  }

  const openMail = () => { setMailMsg(null); mailDlg.current?.showModal() }
  const send = async () => {
    setSending(true)
    setMailMsg(null)
    try {
      const body: Record<string, string> = { range: range.range }
      if (range.range === 'custom') { body.from = range.from; body.to = range.to }
      if (mailTo === 'address') body.address = address.trim()
      const r = await fetch('/api/prayer/email-list', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; sent?: number; failed?: string[]; error?: string }
      if (!r.ok || j.error) setMailMsg({ ok: false, text: j.error ?? 'Couldn’t send. Try again.' })
      else {
        const failed = Array.isArray(j.failed) ? j.failed : []
        setMailMsg({ ok: failed.length === 0, text: `Sent to ${j.sent ?? 0}${failed.length ? ` — couldn’t send to ${failed.join(', ')}` : ''}` })
      }
    } catch {
      setMailMsg({ ok: false, text: 'Couldn’t send. Check your connection and try again.' })
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <div className="prayer-admin__toolbar">
        <label className="prayer-admin__field">
          <span>Show</span>
          <select value={q.range} onChange={(e) => { const next = { ...q, range: e.target.value }; setQ(next); if (e.target.value !== 'custom') go(next) }}>
            {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </label>
        {q.range === 'custom' ? (
          <>
            <label className="prayer-admin__field"><span>From</span><input type="date" value={q.from} onChange={(e) => setQ({ ...q, from: e.target.value })} /></label>
            <label className="prayer-admin__field"><span>To</span><input type="date" value={q.to} onChange={(e) => setQ({ ...q, to: e.target.value })} /></label>
            <button type="button" className="prayer-admin__btn" disabled={!customReady} onClick={() => go(q)}>Show</button>
          </>
        ) : null}
        <span className="prayer-admin__count" role="status">{rows.length} {rows.length === 1 ? 'intention' : 'intentions'}</span>
        <div className="prayer-admin__tools">
          {fresh.length > 0 ? <button type="button" className="prayer-admin__btn" onClick={approveAll} disabled={busy !== null}>{busy === 'all' ? 'Approving…' : `Approve all (${fresh.length})`}</button> : null}
          <a className="prayer-admin__btn prayer-admin__btn--ghost" href={`/api/prayer/xlsx?${params}`} download>Download .xlsx</a>
          <button type="button" className="prayer-admin__btn prayer-admin__btn--ghost" onClick={() => window.open(`/admin/prayer/print?${params}`)}>Print</button>
          <button type="button" className="prayer-admin__btn prayer-admin__btn--ghost" onClick={openMail}>Email this list</button>
        </div>
      </div>

      {error ? <p className="prayer-admin__error" role="alert">{error}</p> : null}

      {rows.length === 0 ? (
        <p className="prayer-admin__empty">No intentions in this range.</p>
      ) : (
        <>
        <div className="prayer-admin__select">
          <label className="prayer-admin__check"><input ref={allBox} type="checkbox" checked={allPicked} onChange={toggleAll} disabled={busy !== null} /> Select all</label>
          {pickedRows.length > 0 ? (
            <>
              <span>{pickedRows.length} selected</span>
              <button type="button" className="prayer-admin__btn prayer-admin__btn--danger" disabled={busy !== null} onClick={() => askDelete(pickedRows)}>Delete selected ({pickedRows.length})</button>
            </>
          ) : null}
        </div>
        <table className="prayer-admin__table">
          <thead>
            <tr>
              <th scope="col" className="prayer-admin__pick"><span className="prayer-admin__sr">Select</span></th>
              <th scope="col">Received</th>
              <th scope="col">Display name</th>
              <th scope="col">Full name</th>
              <th scope="col">Intention</th>
              <th scope="col">Status</th>
              <th scope="col"><span className="prayer-admin__sr">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i.id} data-intention={i.id} className={i.id === focusId ? 'prayer-admin__row prayer-admin__row--focus' : 'prayer-admin__row'}>
                <td className="prayer-admin__pick"><input type="checkbox" checked={picked.has(i.id)} onChange={() => toggle(i.id)} disabled={busy !== null} aria-label={`Select ${displayName(i)}, ${received(i.createdAt)}`} /></td>
                <td data-label="Received" className="prayer-admin__when">{received(i.createdAt)}</td>
                <td data-label="Display name"><strong>{displayName(i)}</strong></td>
                <td data-label="Full name">{[i.firstName, i.lastName].filter(Boolean).join(' ') || '—'}</td>
                <td data-label="Intention" className="prayer-admin__text">{i.intention}</td>
                <td data-label="Status"><span className="prayer-admin__chip" data-status={i.status}>{STATUS_LABEL[i.status]}</span>{i.emailStatus === 'failed' ? <span className="prayer-admin__chip prayer-admin__chip--fail" title={i.emailError ?? undefined}>Email failed</span> : null}</td>
                <td className="prayer-admin__actions">
                  {i.status !== 'approved' ? <button type="button" data-act="approve" className="prayer-admin__btn" disabled={busy !== null} onClick={() => setStatus(i, 'approved')}>Approve</button> : null}
                  {i.status !== 'hidden' ? <button type="button" data-act="hide" className="prayer-admin__btn prayer-admin__btn--ghost" disabled={busy !== null} onClick={() => setStatus(i, 'hidden')}>Hide</button> : null}
                  <button type="button" data-act="delete" className="prayer-admin__btn prayer-admin__btn--danger" disabled={busy !== null} onClick={() => askDelete([i])}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </>
      )}

      <dialog ref={delDlg} className="prayer-dialog" aria-labelledby="prayer-del-title" onClose={() => { setDoomed([]); setDelError(null) }}>
        <div className="prayer-dialog__body">
          <h2 id="prayer-del-title">{doomed.length > 1 ? `Delete ${doomed.length} intentions?` : 'Delete this intention?'}</h2>
          <p className="prayer-dialog__meta">{doomed.length === 1 ? `${displayName(doomed[0])} · ${received(doomed[0].createdAt)}. ` : ''}This can’t be undone.</p>
          {delError ? <p className="prayer-dialog__error" role="alert">{delError}</p> : null}
          <div className="prayer-dialog__actions">
            <button type="button" className="prayer-admin__btn prayer-admin__btn--ghost" onClick={() => delDlg.current?.close()} disabled={busy !== null}>Cancel</button>
            <button type="button" className="prayer-admin__btn prayer-admin__btn--danger" onClick={doDelete} disabled={busy !== null}>{busy !== null ? 'Deleting…' : doomed.length > 1 ? `Delete ${doomed.length}` : 'Delete'}</button>
          </div>
        </div>
      </dialog>

      <dialog ref={mailDlg} className="prayer-dialog" aria-labelledby="prayer-mail-title">
        <div className="prayer-dialog__body">
          <h2 id="prayer-mail-title">Email this list</h2>
          <p className="prayer-dialog__meta">{rows.length} {rows.length === 1 ? 'intention' : 'intentions'} · {RANGES.find((r) => r.value === range.range)?.label}</p>
          <label className="prayer-dialog__radio"><input type="radio" name="prayer-mail-to" checked={mailTo === 'list'} onChange={() => setMailTo('list')} /> Send to the daily-list recipients</label>
          <label className="prayer-dialog__radio"><input type="radio" name="prayer-mail-to" checked={mailTo === 'address'} onChange={() => setMailTo('address')} /> Send to this address</label>
          {mailTo === 'address' ? (
            <label className="prayer-dialog__field"><span>Email address</span><input type="email" autoComplete="off" value={address} onChange={(e) => setAddress(e.target.value)} /></label>
          ) : null}
          {mailMsg ? <p className={mailMsg.ok ? 'prayer-dialog__ok' : 'prayer-dialog__error'} role={mailMsg.ok ? 'status' : 'alert'}>{mailMsg.text}</p> : null}
          <div className="prayer-dialog__actions">
            <button type="button" className="prayer-admin__btn prayer-admin__btn--ghost" onClick={() => mailDlg.current?.close()}>Close</button>
            <button type="button" className="prayer-admin__btn" onClick={send} disabled={sending || (mailTo === 'address' && !address.trim()) }>{sending ? 'Sending…' : 'Send'}</button>
          </div>
        </div>
      </dialog>
    </>
  )
}
