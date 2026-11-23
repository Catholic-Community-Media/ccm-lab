'use client'
import { useEffect, useState } from 'react'
import { TIME_OPTIONS, formatChicagoTime } from '@/lib/schedule/chicago'
import { TIER_LABEL, type Drive, type Match, type PledgeStateName, type Shoutout } from '@/lib/pledge/types'
import { confetti } from '@/lib/pledge/confetti'
import './pledge.css'

type Props = { canRun: boolean; drives: { id: number; name: string }[]; drive: Drive | null; state: PledgeStateName; status: string; liveOverridden: boolean; driveOverridden: boolean
  matches: Match[]; activeMatchId: number | null; shoutouts: Shoutout[] }
const money = (n: number) => `$${n.toLocaleString('en-US')}`
const when = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', minute: '2-digit' })
const reload = () => window.location.reload()
/** Celebrate, then reload once the confetti has fallen. */
const celebrate = (big = false) => { confetti(big); setTimeout(reload, big ? 3800 : 1800) }

async function post(url: string, body: unknown): Promise<string | null> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) })
  if (r.ok) return null
  const j = await r.json().catch(() => ({}))
  return (j as { error?: string }).error ?? 'That didn’t work. Try again.'
}
async function patch(url: string, body: unknown): Promise<string | null> {
  const r = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) })
  if (r.ok) return null
  const j = await r.json().catch(() => ({}))
  return (j as { errors?: { message?: string }[] }).errors?.[0]?.message ?? 'That didn’t save. Try again.'
}

export function PledgeDashboard(p: Props) {
  const d = p.drive
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<'start' | 'end' | null>(null)
  const [untilTime, setUntilTime] = useState('10:30')
  const run = async (fn: () => Promise<string | null>) => { setBusy(true); setError(null); const e = await fn(); setBusy(false); if (e) setError(e); else reload() }
  const live = (action: unknown) => run(() => post('/api/pledge/live', { driveId: d!.id, action }))
  const driveAct = (action: 'start' | 'end' | 'auto') => run(() => post('/api/pledge/drive', { driveId: d!.id, action }))
  const matchAct = (matchId: number, action: unknown) => run(() => post('/api/pledge/match', { matchId, action }))

  return (
    <>
      {error ? <p className="pledge-admin__error" role="alert">{error}</p> : null}
      <section className={`pledge-admin__strip pledge-admin__strip--${p.state}`} aria-label="Pledge status">
        <p className="pledge-admin__status" data-testid="pledge-status">{p.state === 'live' ? <span className="pledge-admin__pulse" aria-hidden="true" /> : null}{p.status}</p>
        {/* Live and drive controls: admins and editors only (the endpoints refuse anyone else too). */}
        {d && p.canRun ? (
          <div className="pledge-admin__controls">
            <div className="pledge-admin__group" role="group" aria-label="Live segment">
              <button type="button" className="pledge-admin__btn pledge-admin__btn--live" disabled={busy} onClick={() => live({ kind: 'goLive' })}>Go live now</button>
              <span className="pledge-admin__extend">
                Extend
                {[15, 30, 60].map((m) => <button key={m} type="button" className="pledge-admin__btn pledge-admin__btn--ghost" disabled={busy} onClick={() => live({ kind: 'extend', minutes: m })}>+{m}</button>)}
                <label className="pledge-admin__sr" htmlFor="pledge-until">Until</label>
                <select id="pledge-until" value={untilTime} onChange={(e) => setUntilTime(e.target.value)}>{TIME_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" disabled={busy} onClick={() => live({ kind: 'until', time: untilTime })}>Until</button>
              </span>
              <button type="button" className="pledge-admin__btn" disabled={busy} onClick={() => live({ kind: 'end' })}>End live now</button>
              {p.liveOverridden ? <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" disabled={busy} onClick={() => live({ kind: 'auto' })}>Back to Auto</button> : null}
            </div>
            <div className="pledge-admin__group" role="group" aria-label="Drive">
              {confirm ? (
                <span className="pledge-admin__confirm">
                  {confirm === 'end' ? 'End the drive today?' : 'Start the drive today?'}
                  <button type="button" className="pledge-admin__btn pledge-admin__btn--danger" disabled={busy} onClick={() => driveAct(confirm)}>Yes</button>
                  <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" onClick={() => setConfirm(null)}>Cancel</button>
                </span>
              ) : (
                <>
                  <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" onClick={() => setConfirm('start')}>Start drive now</button>
                  <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" onClick={() => setConfirm('end')}>End drive now</button>
                  {p.driveOverridden ? <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" disabled={busy} onClick={() => driveAct('auto')}>Back to Auto</button> : null}
                </>
              )}
            </div>
          </div>
        ) : null}
      </section>

      {d ? (
        <div className="pledge-admin__grid">
          <Numbers drive={d} onError={setError} />
          <Shoutouts driveId={d.id} initial={p.shoutouts} clubs={d.clubs.map((c) => c.name)} onError={setError} />
          <section className="pledge-admin__panel" aria-labelledby="pa-matches">
            <h2 id="pa-matches">Matches</h2>
            {p.matches.length === 0 ? <p className="pledge-admin__muted">No matching windows yet.</p> : (
              <ul className="pledge-admin__list">
                {p.matches.map((m) => (
                  <li key={m.id} className={m.id === p.activeMatchId ? 'pledge-admin__on' : undefined}>
                    <strong>{m.sponsor}</strong> · up to {money(m.amount)} · {when.format(new Date(m.start))}–{formatChicagoTime(Date.parse(m.end))}
                    {m.id === p.activeMatchId ? <span className="pledge-admin__chip">Now</span> : null}
                    <span className="pledge-admin__row-actions">
                      <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" disabled={busy} onClick={() => matchAct(m.id, { kind: 'start' })}>Start now</button>
                      <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" disabled={busy} onClick={() => matchAct(m.id, { kind: 'extend', minutes: 15 })}>Extend +15</button>
                      <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" disabled={busy} onClick={() => matchAct(m.id, { kind: 'end' })}>End now</button>
                      {m.override !== 'auto' ? <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" disabled={busy} onClick={() => matchAct(m.id, { kind: 'auto' })}>Back to Auto</button> : null}
                      <a className="pledge-admin__link" href={`/admin/collections/pledgeMatches/${m.id}`}>Edit</a>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a className="pledge-admin__btn pledge-admin__btn--ghost" href="/admin/collections/pledgeMatches/create">Add match</a>
          </section>
          {p.canRun ? <DrivePanel drives={p.drives} drive={d} onError={setError} /> : null}
        </div>
      ) : p.canRun ? <DrivePanel drives={p.drives} drive={null} onError={setError} /> : <p className="pledge-admin__muted">No pledge drive is set up yet.</p>}
    </>
  )
}

function Numbers({ drive, onError }: { drive: Drive; onError: (e: string | null) => void }) {
  const [v, setV] = useState({ total: drive.total, giftCount: drive.giftCount, goal: drive.goal, clubs: drive.clubs.map((c) => c.newMembers) })
  const [saving, setSaving] = useState(false)
  const save = async () => {
    setSaving(true)
    const e = await patch(`/api/pledgeDrives/${drive.id}`, { total: v.total, giftCount: v.giftCount, goal: v.goal, clubs: drive.clubs.map((c, i) => ({ id: c.id, name: c.name, zeffyUrl: c.zeffyUrl, newMembers: v.clubs[i] })) })
    // Reaching the goal gets the big burst. The button stays disabled until the reload.
    if (e) { setSaving(false); onError(e) } else celebrate(drive.total < v.goal && v.total >= v.goal)
  }
  const field = (label: string, value: number, set: (n: number) => void, id: string) => (
    <label className="pledge-admin__field" htmlFor={id}>{label}<input id={id} type="number" min={0} inputMode="numeric" value={value} onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))} /></label>
  )
  return (
    <section className="pledge-admin__panel" aria-labelledby="pa-numbers">
      <h2 id="pa-numbers">Numbers</h2>
      <div className="pledge-admin__fields">
        {field('Total raised ($)', v.total, (n) => setV({ ...v, total: n }), 'pa-total')}
        {field('Gifts', v.giftCount, (n) => setV({ ...v, giftCount: n }), 'pa-gifts')}
        {field('Goal ($)', v.goal, (n) => setV({ ...v, goal: n }), 'pa-goal')}
        {drive.clubs.map((c, i) => field(`${c.name} · new members`, v.clubs[i], (n) => setV({ ...v, clubs: v.clubs.map((x, j) => (j === i ? n : x)) }), `pa-club-${i}`))}
      </div>
      <button type="button" className="pledge-admin__btn" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save numbers'}</button>
      {drive.numbersUpdatedAt ? <p className="pledge-admin__muted">Updated by {drive.numbersUpdatedBy} at {formatChicagoTime(Date.parse(drive.numbersUpdatedAt))}</p> : null}
    </section>
  )
}

function Shoutouts({ driveId, initial, clubs, onError }: { driveId: number; initial: Shoutout[]; clubs: string[]; onError: (e: string | null) => void }) {
  const [rows, setRows] = useState(initial)
  const [show, setShow] = useState<'new' | 'approved' | 'hidden'>('new')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ firstName: '', place: '', tier: 'none', club: '', anonymous: false, note: '' })
  useEffect(() => {
    const t = setInterval(async () => {
      const r = await fetch(`/api/pledgeShoutouts?depth=0&limit=300&sort=-createdAt&where[drive][equals]=${driveId}`, { credentials: 'include' }).catch(() => null)
      if (r?.ok) setRows(((await r.json()) as { docs: Shoutout[] }).docs)
    }, 20_000)
    return () => clearInterval(t)
  }, [driveId])
  const setStatus = async (id: number, status: 'approved' | 'hidden') => {
    const e = await patch(`/api/pledgeShoutouts/${id}`, { status })
    if (e) return onError(e)
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)))
    if (status === 'approved') confetti()
  }
  const add = async () => {
    const r = await fetch('/api/pledgeShoutouts', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, club: form.club || null, note: form.note || null, drive: driveId }) })
    if (!r.ok) return onError('That shout-out didn’t save. A first name is required.')
    celebrate()
  }
  const list = rows.filter((r) => r.status === show)
  const newCount = rows.filter((r) => r.status === 'new').length
  return (
    <section className="pledge-admin__panel" aria-labelledby="pa-shout">
      <h2 id="pa-shout">Shout-outs {newCount ? <span className="pledge-admin__chip">{newCount} new</span> : null}</h2>
      <div className="pledge-admin__tabs" role="group" aria-label="Show">
        {(['new', 'approved', 'hidden'] as const).map((s) => <button key={s} type="button" aria-pressed={show === s} className="pledge-admin__btn pledge-admin__btn--ghost" onClick={() => setShow(s)}>{s[0].toUpperCase() + s.slice(1)}</button>)}
      </div>
      {list.length === 0 ? <p className="pledge-admin__muted">Nothing here.</p> : (
        <ul className="pledge-admin__list" data-testid="pledge-queue">
          {list.map((s) => (
            <li key={s.id}>
              <strong>{s.firstName}</strong>{s.anonymous ? <span className="pledge-admin__chip">Anonymous</span> : null} · {s.place || '—'}
              {s.tier !== 'none' ? <span className="pledge-admin__chip pledge-admin__chip--gold">{TIER_LABEL[s.tier]}</span> : null}
              {s.club ? <> · joined {s.club}</> : null}
              {s.note ? <p className="pledge-admin__note">{s.note}</p> : null}
              <span className="pledge-admin__row-actions">
                {s.status !== 'approved' ? <button type="button" className="pledge-admin__btn" onClick={() => setStatus(s.id, 'approved')}>Approve</button> : null}
                {s.status !== 'hidden' ? <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" onClick={() => setStatus(s.id, 'hidden')}>Hide</button> : null}
              </span>
            </li>
          ))}
        </ul>
      )}
      {adding ? (
        <div className="pledge-admin__fields">
          <label className="pledge-admin__field">First name<input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></label>
          <label className="pledge-admin__field">City or parish<input value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} /></label>
          <label className="pledge-admin__field">Gift level<select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>{Object.entries(TIER_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="pledge-admin__field">Joined club<select value={form.club} onChange={(e) => setForm({ ...form, club: e.target.value })}><option value="">—</option>{clubs.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="pledge-admin__check"><input type="checkbox" checked={form.anonymous} onChange={(e) => setForm({ ...form, anonymous: e.target.checked })} /> Do not mention name on air: Anonymous</label>
          <label className="pledge-admin__field">Note for on air<input value={form.note} maxLength={200} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
          <button type="button" className="pledge-admin__btn" onClick={add}>Save shout-out</button>
        </div>
      ) : <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" onClick={() => setAdding(true)}>Add shout-out</button>}
    </section>
  )
}

function DrivePanel({ drives, drive, onError }: { drives: { id: number; name: string }[]; drive: Drive | null; onError: (e: string | null) => void }) {
  const [n, setN] = useState({ name: '', startDate: '', endDate: '' })
  const [open, setOpen] = useState(drive == null)
  const create = async () => {
    const r = await fetch('/api/pledge/new-drive', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(n) })
    const j = (await r.json().catch(() => ({}))) as { id?: number; error?: string }
    if (!r.ok || !j.id) return onError(j.error ?? 'Couldn’t create the drive.')
    window.location.assign(`/admin/pledge?drive=${j.id}`)
  }
  return (
    <section className="pledge-admin__panel" aria-labelledby="pa-drive">
      <h2 id="pa-drive">Drive</h2>
      {drive ? (
        <>
          <label className="pledge-admin__field" htmlFor="pa-pick">Showing
            <select id="pa-pick" value={drive.id} onChange={(e) => window.location.assign(`/admin/pledge?drive=${e.target.value}`)}>{drives.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          </label>
          <p className="pledge-admin__muted">{drive.startDate} to {drive.endDate} · live {drive.liveBlock.start}–{drive.liveBlock.end} each day</p>
          <a className="pledge-admin__btn pledge-admin__btn--ghost" href={`/admin/collections/pledgeDrives/${drive.id}`}>Drive settings: dates, live times, phones, clubs, passcode, Thank You</a>
        </>
      ) : null}
      {open ? (
        <div className="pledge-admin__fields">
          <label className="pledge-admin__field">Name<input value={n.name} placeholder="Spring 2028" onChange={(e) => setN({ ...n, name: e.target.value })} /></label>
          <label className="pledge-admin__field">Starts<input type="date" value={n.startDate} onChange={(e) => setN({ ...n, startDate: e.target.value })} /></label>
          <label className="pledge-admin__field">Ends<input type="date" value={n.endDate} onChange={(e) => setN({ ...n, endDate: e.target.value })} /></label>
          <button type="button" className="pledge-admin__btn" onClick={create}>Create drive</button>
        </div>
      ) : <button type="button" className="pledge-admin__btn pledge-admin__btn--ghost" onClick={() => setOpen(true)}>New drive</button>}
    </section>
  )
}
