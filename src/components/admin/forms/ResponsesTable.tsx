'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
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

  return (
    <>
      <div className="forms-admin__toolbar">
        <input type="search" className="forms-admin__search" aria-label="Search responses" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="forms-admin__count" role="status">{count} {count === 1 ? 'response' : 'responses'}</span>
        <a className="forms-admin__btn" href={href} download>Download Excel (.xlsx)</a>
      </div>

      <div className="forms-admin__scroll" tabIndex={0} role="region" aria-label="Responses table">
        <table className="forms-admin__table">
          <thead>
            <tr>
              <th scope="col" aria-sort={aria('date')}><button type="button" onClick={() => toggle('date')}>Date{mark('date')}</button></th>
              {sheet.columns.map((c) => (
                <th key={c.key} scope="col" aria-sort={aria(c.key)}><button type="button" onClick={() => toggle(c.key)}>{c.label}{mark(c.key)}</button></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.rows.map((r) => (
              <tr key={r.id} onClick={() => show(r.id)}>
                <th scope="row" className="forms-admin__date">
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
          </div>
        ) : null}
      </dialog>
    </>
  )
}
