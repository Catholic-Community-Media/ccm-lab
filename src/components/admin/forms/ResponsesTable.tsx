'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { chicagoDateLabel, filterSort, type Sheet, type SheetRow } from '@/lib/forms/sheet'
import './responses.css'

type Sort = { key: string; dir: 'asc' | 'desc' }

function statusLine(r: SheetRow): string {
  switch (r.emailStatus) {
    case 'sent': return 'Email sent'
    case 'failed': return `Email failed: ${r.emailError ?? 'unknown error'}`
    case 'skipped': return 'Not emailed — this form had no recipients'
    case 'notConfigured': return 'Not emailed — email isn’t set up yet'
    default: return 'Email pending (one retry)'
  }
}

export function ResponsesTable({ sheet, formId, openId }: { sheet: Sheet; formId: number; openId: number | null }) {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<Sort>({ key: 'date', dir: 'desc' })
  const [open, setOpen] = useState<number | null>(openId)
  const dlg = useRef<HTMLDialogElement>(null)
  const confirmDlg = useRef<HTMLDialogElement>(null)
  const selectAll = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [doomed, setDoomed] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const view = useMemo(() => filterSort(sheet, q, sort), [sheet, q, sort])
  const current = open != null ? sheet.rows.find((r) => r.id === open) ?? null : null
  const href = `/api/form-responses/xlsx?form=${formId}&q=${encodeURIComponent(q)}&sort=${encodeURIComponent(sort.key)}&dir=${sort.dir}`

  useEffect(() => {
    const d = dlg.current
    if (!d) return
    if (current && !d.open) d.showModal()
    if (!current && d.open) d.close()
  }, [current])

  const show = (id: number | null) => {
    setOpen(id)
    const u = new URL(window.location.href)
    if (id == null) u.searchParams.delete('open')
    else u.searchParams.set('open', String(id))
    window.history.replaceState(null, '', u)
  }
  const toggle = (key: string) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
  const aria = (key: string) => (sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined)
  const mark = (key: string) => (sort.key === key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : '')
  const count = view.rows.length
  // Only rows still shown count as selected (search narrows; deletes and refreshes drop rows).
  const selected = view.rows.filter((r) => picked.has(r.id)).map((r) => r.id)
  const allShown = count > 0 && selected.length === count

  useEffect(() => {
    if (selectAll.current) selectAll.current.indeterminate = selected.length > 0 && !allShown
  }, [selected.length, allShown])

  const pick = (id: number, on: boolean) => setPicked((p) => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n })
  const pickAll = (on: boolean) => setPicked(on ? new Set(view.rows.map((r) => r.id)) : new Set())
  const askDelete = (ids: number[]) => { setError(null); setDoomed(ids); confirmDlg.current?.showModal() }
  const doDelete = async () => {
    setBusy(true)
    setError(null)
    try {
      const r = await fetch(`/api/form-submissions?where[id][in]=${doomed.join(',')}&depth=0`, { method: 'DELETE', credentials: 'include' })
      if (!r.ok) throw new Error(String(r.status))
      confirmDlg.current?.close()
      if (current && doomed.includes(current.id)) dlg.current?.close()
      setPicked((p) => new Set([...p].filter((id) => !doomed.includes(id))))
      router.refresh()
    } catch {
      setError('Couldn’t delete. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }
  const nDoomed = doomed.length

  return (
    <>
      <div className="forms-admin__toolbar">
        <input type="search" className="forms-admin__search" aria-label="Search responses" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="forms-admin__count" role="status">{count} {count === 1 ? 'response' : 'responses'}</span>
        {selected.length > 0
          ? <button type="button" className="forms-admin__btn forms-admin__btn--danger" onClick={() => askDelete(selected)}>Delete selected ({selected.length})</button>
          : null}
        <a className="forms-admin__btn" href={href} download>Download Excel (.xlsx)</a>
      </div>

      <div className="forms-admin__scroll" tabIndex={0} role="region" aria-label="Responses table">
        <table className="forms-admin__table">
          <thead>
            <tr>
              <th scope="col" aria-sort={aria('date')}>
                <input ref={selectAll} type="checkbox" className="forms-admin__check" aria-label="Select all shown responses" checked={allShown} onChange={(e) => pickAll(e.target.checked)} />
                <button type="button" onClick={() => toggle('date')}>Date{mark('date')}</button>
              </th>
              {sheet.columns.map((c) => (
                <th key={c.key} scope="col" aria-sort={aria(c.key)}><button type="button" onClick={() => toggle(c.key)}>{c.label}{mark(c.key)}</button></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.rows.map((r) => (
              <tr key={r.id} onClick={() => show(r.id)}>
                <th scope="row" className="forms-admin__date">
                  <input type="checkbox" className="forms-admin__check" aria-label={`Select response #${r.id} from ${r.name}`} checked={picked.has(r.id)} onClick={(e) => e.stopPropagation()} onChange={(e) => pick(r.id, e.target.checked)} />
                  <button type="button" onClick={(e) => { e.stopPropagation(); show(r.id) }}>{chicagoDateLabel(r.createdAt)}</button>
                  {r.emailStatus === 'failed' ? <span className="forms-admin__chip">Email failed</span> : null}
                </th>
                {sheet.columns.map((c) => <td key={c.key} title={r.cells[c.key]}>{r.cells[c.key]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="forms-admin__cards" aria-label="Responses">
        {view.rows.map((r) => (
          <li key={r.id}>
            <input type="checkbox" className="forms-admin__check" aria-label={`Select response #${r.id} from ${r.name}`} checked={picked.has(r.id)} onChange={(e) => pick(r.id, e.target.checked)} />
            <button type="button" onClick={() => show(r.id)}>
              <span className="forms-admin__card-date">{chicagoDateLabel(r.createdAt)}{r.emailStatus === 'failed' ? <span className="forms-admin__chip">Email failed</span> : null}</span>
              <strong>{r.name}</strong>
              {sheet.columns.map((c) => r.cells[c.key]).filter((v) => v && v !== r.name).slice(0, 2).map((v, i) => <span key={i} className="forms-admin__card-line">{v}</span>)}
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dlg}
        className="forms-admin__panel"
        aria-labelledby="forms-admin-panel-title"
        onClose={() => show(null)}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
      >
        {current ? (
          <div className="forms-admin__panel-body">
            <div className="forms-admin__panel-head">
              <h2 id="forms-admin-panel-title">#{current.id} · {current.name}</h2>
              <button type="button" className="forms-admin__btn forms-admin__btn--ghost" onClick={() => dlg.current?.close()}>Close</button>
            </div>
            <p className="forms-admin__meta">{chicagoDateLabel(current.createdAt)}</p>
            {current.replyHref
              ? <a className="forms-admin__btn" href={current.replyHref}>Reply to {current.name}</a>
              : <p className="forms-admin__meta">No email address given</p>}
            <p className="forms-admin__status" data-status={current.emailStatus}>{statusLine(current)}</p>
            <dl className="forms-admin__fields">
              {sheet.columns.map((c) => (
                <div key={c.key}>
                  <dt>{c.label}</dt>
                  <dd>{current.cells[c.key] || '—'}</dd>
                </div>
              ))}
            </dl>
            <button type="button" className="forms-admin__btn forms-admin__btn--danger forms-admin__panel-delete" onClick={() => askDelete([current.id])}>Delete this response</button>
          </div>
        ) : null}
      </dialog>

      <dialog ref={confirmDlg} className="forms-admin__confirm" aria-labelledby="forms-admin-confirm-title" onClose={() => setError(null)}>
        <div className="forms-admin__panel-body">
          <h2 id="forms-admin-confirm-title">Delete {nDoomed === 1 ? '1 response' : `${nDoomed} responses`}?</h2>
          <p className="forms-admin__meta">This can’t be undone. The emails in Gmail stay.</p>
          {error ? <p className="forms-admin__error" role="alert">{error}</p> : null}
          <div className="forms-admin__confirm-actions">
            <button type="button" className="forms-admin__btn forms-admin__btn--ghost" onClick={() => confirmDlg.current?.close()} disabled={busy}>Cancel</button>
            <button type="button" className="forms-admin__btn forms-admin__btn--danger" onClick={doDelete} disabled={busy}>{busy ? 'Deleting…' : 'Delete'}</button>
          </div>
        </div>
      </dialog>
    </>
  )
}
