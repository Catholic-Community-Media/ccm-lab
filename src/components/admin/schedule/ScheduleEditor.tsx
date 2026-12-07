'use client'
import { useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { TIME_OPTIONS } from '@/lib/schedule/chicago'
import type { Airtime } from '@/lib/schedule/airtimes'
import { PRODUCED_BY_OPTIONS } from '@/lib/shows/producedBy'
import './scheduleEditor.css'

export type EditableRow = { showId: number; showName: string; producedBy: string; base: string; airtime: Airtime }
type Props = { rows: Record<string, EditableRow>; shows: { id: number; name: string }[]; networks: { id: number; name: string }[]; actions?: ReactNode; children: ReactNode }

const DAYS = [['1', 'Mon'], ['2', 'Tue'], ['3', 'Wed'], ['4', 'Thu'], ['5', 'Fri'], ['6', 'Sat'], ['0', 'Sun']] as const
const BLANK: Airtime = { days: [], start: '13:00', end: '14:00', market: 'both', live: false, video: false, pledgeSegment: false, encore: false }
const NEW = 'new'
type Mode = { kind: 'view'; rowId: string } | { kind: 'edit'; rowId: string } | { kind: 'add' } | null

export function ScheduleEditor({ rows, shows, networks, actions, children }: Props) {
  const router = useRouter()
  const dlg = useRef<HTMLDialogElement>(null)
  const confirmDlg = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<Mode>(null)
  const [form, setForm] = useState<Airtime>(BLANK)
  const [showPick, setShowPick] = useState<string>('')
  const [newShow, setNewShow] = useState({ name: '', producedBy: '', network: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  // Fresh `updatedAt` of the show picked in Add airtime; never kept across picks or saves.
  const [pickedBase, setPickedBase] = useState<{ id: number; status: 'loading' | 'ready' | 'error'; value?: string } | null>(null)
  const pickToken = useRef(0)
  const row = mode && mode.kind !== 'add' ? rows[mode.rowId] : undefined

  const open = (m: Mode) => { setError(null); setMode(m); if (!dlg.current?.open) dlg.current?.showModal() }
  const close = () => dlg.current?.close()
  const onCalendarClick = (e: React.MouseEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-airtime]')?.dataset.airtime
    if (id && rows[id]) open({ kind: 'view', rowId: id })
  }
  const startAdd = () => { pickToken.current++; setPickedBase(null); setForm(BLANK); setShowPick(''); setNewShow({ name: '', producedBy: '', network: '' }); open({ kind: 'add' }) }
  const startEdit = () => { if (row && mode && mode.kind !== 'add') { setForm(row.airtime); open({ kind: 'edit', rowId: mode.rowId }) } }

  const send = async (body: Record<string, unknown>, report: (m: string | null) => void = setError) => {
    setBusy(true); report(null)
    try {
      const r = await fetch('/api/schedule/airtime', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      const j = (await r.json().catch(() => ({}))) as { error?: string }
      if (!r.ok) { report(j.error ?? 'Couldn’t save. Try again.'); return false }
      pickToken.current++; setPickedBase(null)
      confirmDlg.current?.close(); close(); router.refresh(); return true
    } catch { report('Couldn’t save. Check your connection and try again.'); return false } finally { setBusy(false) }
  }
  const baseLoading = mode?.kind === 'add' && showPick !== '' && showPick !== NEW && pickedBase?.status !== 'ready'
  const save = () => {
    if (mode?.kind === 'edit' && row) return send({ op: 'update', showId: row.showId, base: row.base, rowId: mode.rowId, airtime: form })
    if (showPick === NEW) return send({ op: 'add', newShow: { name: newShow.name, producedBy: newShow.producedBy, network: newShow.network ? Number(newShow.network) : null }, airtime: form })
    if (pickedBase?.status !== 'ready' || pickedBase.id !== Number(showPick)) return
    return send({ op: 'add', showId: pickedBase.id, base: pickedBase.value, airtime: form })
  }
  // Every pick re-fetches the show's current updatedAt (the concurrency base); nothing is reused.
  const pickShow = async (v: string) => {
    setShowPick(v); setError(null)
    const token = ++pickToken.current
    if (!v || v === NEW) { setPickedBase(null); return }
    const id = Number(v)
    setPickedBase({ id, status: 'loading' })
    try {
      const r = await fetch(`/api/shows/${id}?depth=0&select[updatedAt]=true`, { credentials: 'include', cache: 'no-store' })
      if (!r.ok) throw new Error('load')
      const d = (await r.json()) as { updatedAt?: string }
      if (!d.updatedAt) throw new Error('load')
      if (token === pickToken.current) setPickedBase({ id, status: 'ready', value: d.updatedAt })
    } catch {
      if (token === pickToken.current) { setPickedBase({ id, status: 'error' }); setError('Couldn’t load that show. Try again.') }
    }
  }
  const set = <K extends keyof Airtime>(k: K, v: Airtime[K]) => setForm((f) => ({ ...f, [k]: v }))
  const toggleDay = (d: string) => set('days', form.days.includes(d) ? form.days.filter((x) => x !== d) : [...form.days, d])
  const editing = mode?.kind === 'edit' || mode?.kind === 'add'

  return (
    <div className="sched-edit">
      <div className="sched-admin__actions"><button type="button" className="btn btn--style-primary btn--size-medium" onClick={startAdd}>Add airtime</button>{actions}</div>
      <div onClick={onCalendarClick}>{children}</div>
      <dialog ref={dlg} className="sched-edit__panel" aria-labelledby="sched-edit-title" onClose={() => setMode(null)}>
        <div className="sched-edit__body">
          {(mode?.kind === 'view' || mode?.kind === 'edit') && !row ? (
            <>
              <h2 id="sched-edit-title">Airtime unavailable</h2>
              <p>This airtime was changed or removed. Close and look again.</p>
              <div className="sched-edit__actions"><button type="button" className="btn btn--style-secondary btn--size-medium" onClick={close}>Close</button></div>
            </>
          ) : null}
          {mode?.kind === 'view' && row ? (
            <>
              <h2 id="sched-edit-title">{row.showName}{row.airtime.encore ? ' (Encore)' : ''}</h2>
              <p className="sched-edit__meta">{PRODUCED_BY_OPTIONS.find((o) => o.value === row.producedBy)?.label ?? ''}</p>
              <p>{DAYS.filter(([v]) => row.airtime.days.includes(v)).map(([, l]) => l).join(', ')} · {TIME_OPTIONS.find((t) => t.value === row.airtime.start)?.label}–{TIME_OPTIONS.find((t) => t.value === row.airtime.end)?.label} · {row.airtime.market === 'both' ? 'Both markets' : row.airtime.market === 'br' ? 'Baton Rouge' : 'New Orleans'}</p>
              <p className="sched-edit__meta">{[row.airtime.live && 'Live', row.airtime.video && 'Video', row.airtime.pledgeSegment && 'Pledge', row.airtime.encore && 'Encore'].filter(Boolean).join(' · ') || '—'}</p>
              <div className="sched-edit__actions">
                <button type="button" className="btn btn--style-primary btn--size-medium" onClick={startEdit}>Edit</button>
                <button type="button" className="btn sched-edit__danger btn--size-medium" onClick={() => { setDeleteError(null); confirmDlg.current?.showModal() }}>Delete this airtime</button>
                <a className="btn btn--style-secondary btn--size-medium" href={`/admin/collections/shows/${row.showId}`}>Open show</a>
                <button type="button" className="btn btn--style-secondary btn--size-medium" onClick={close}>Close</button>
              </div>
            </>
          ) : null}
          {editing && (mode?.kind === 'add' || row) ? (
            <form onSubmit={(e) => { e.preventDefault(); void save() }}>
              <h2 id="sched-edit-title">{mode?.kind === 'add' ? 'Add airtime' : `Edit airtime · ${row?.showName ?? ''}`}</h2>
              {mode?.kind === 'add' ? (
                <label className="sched-edit__field">Show
                  <select required value={showPick} onChange={(e) => void pickShow(e.target.value)}>
                    <option value="">Pick a show…</option>
                    <option value={NEW}>+ New show…</option>
                    {shows.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
              ) : null}
              {mode?.kind === 'add' && showPick === NEW ? (
                <fieldset className="sched-edit__new">
                  <legend>New show (its page starts hidden)</legend>
                  <label className="sched-edit__field">Name<input required value={newShow.name} onChange={(e) => setNewShow({ ...newShow, name: e.target.value })} /></label>
                  <div role="radiogroup" aria-label="Produced by" className="sched-edit__row">
                    {PRODUCED_BY_OPTIONS.map((o) => (
                      <label key={o.value}><input type="radio" name="producedBy" required value={o.value} checked={newShow.producedBy === o.value} onChange={() => setNewShow({ ...newShow, producedBy: o.value })} /> {o.label}</label>
                    ))}
                  </div>
                  {newShow.producedBy === 'other' ? (
                    <label className="sched-edit__field">Provider
                      <select required value={newShow.network} onChange={(e) => setNewShow({ ...newShow, network: e.target.value })}>
                        <option value="">Pick a provider…</option>
                        {networks.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
                      </select>
                    </label>
                  ) : null}
                </fieldset>
              ) : null}
              <fieldset className="sched-edit__row"><legend>Days</legend>
                {DAYS.map(([v, l]) => <label key={v}><input type="checkbox" checked={form.days.includes(v)} onChange={() => toggleDay(v)} /> {l}</label>)}
              </fieldset>
              <div className="sched-edit__row">
                <label className="sched-edit__field">Start<select value={form.start} onChange={(e) => set('start', e.target.value)}>{TIME_OPTIONS.slice(0, 96).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
                <label className="sched-edit__field">End<select value={form.end} onChange={(e) => set('end', e.target.value)}>{TIME_OPTIONS.slice(1).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
                <label className="sched-edit__field">Market<select value={form.market} onChange={(e) => set('market', e.target.value as Airtime['market'])}>
                  <option value="both">Both markets</option><option value="br">Baton Rouge only</option><option value="nola">New Orleans only</option>
                </select></label>
              </div>
              <div className="sched-edit__row">
                <label><input type="checkbox" checked={form.live} onChange={(e) => setForm({ ...form, live: e.target.checked, encore: e.target.checked ? false : form.encore })} /> Live</label>
                <label><input type="checkbox" checked={form.video} onChange={(e) => set('video', e.target.checked)} /> Video</label>
                <label><input type="checkbox" checked={form.pledgeSegment} onChange={(e) => set('pledgeSegment', e.target.checked)} /> Pledge</label>
                <label><input type="checkbox" checked={form.encore} onChange={(e) => setForm({ ...form, encore: e.target.checked, live: e.target.checked ? false : form.live })} /> Encore</label>
              </div>
              {error ? <p className="sched-edit__error" role="alert">{error}</p> : null}
              <div className="sched-edit__actions">
                <button type="submit" className="btn btn--style-primary btn--size-medium" disabled={busy || baseLoading}>{busy ? 'Saving…' : baseLoading && pickedBase?.status === 'loading' ? 'Loading…' : 'Save'}</button>
                <button type="button" className="btn btn--style-secondary btn--size-medium" onClick={close} disabled={busy}>Cancel</button>
              </div>
            </form>
          ) : null}
        </div>
      </dialog>
      <dialog ref={confirmDlg} className="sched-edit__panel sched-edit__confirm" aria-labelledby="sched-edit-confirm" onClose={() => setDeleteError(null)}>
        <div className="sched-edit__body">
          <h2 id="sched-edit-confirm">Delete this airtime?</h2>
          <p>{row?.showName} stays; only this time is removed from the schedule.</p>
          {deleteError ? <p className="sched-edit__error" role="alert">{deleteError}</p> : null}
          <div className="sched-edit__actions">
            <button type="button" className="btn btn--style-secondary btn--size-medium" onClick={() => confirmDlg.current?.close()} disabled={busy}>Cancel</button>
            <button type="button" className="btn sched-edit__danger btn--size-medium" disabled={busy} onClick={() => row && mode && mode.kind !== 'add' && void send({ op: 'delete', showId: row.showId, base: row.base, rowId: mode.rowId }, setDeleteError)}>{busy ? 'Deleting…' : 'Delete'}</button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
