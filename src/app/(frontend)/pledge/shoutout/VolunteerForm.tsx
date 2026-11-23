'use client'
import { useEffect, useRef, useState } from 'react'
import { confetti } from '@/lib/pledge/confetti'
import { ANON_LABEL, SENT, TIER_LABEL, TIERS } from '@/lib/pledge/types'

const BLANK = { firstName: '', place: '', tier: 'none', club: '', anonymous: false, note: '' }

export function VolunteerForm({ unlocked: initial, clubs: initialClubs }: { unlocked: boolean; clubs: string[] }) {
  const [unlocked, setUnlocked] = useState(initial)
  const [clubs, setClubs] = useState(initialClubs)
  const [passcode, setPasscode] = useState('')
  const [f, setF] = useState(BLANK)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const started = useRef(0)
  const hp = useRef<HTMLInputElement>(null)
  useEffect(() => { started.current = Date.now() }, [])

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErrors({})
    const r = await fetch('/api/pledge/volunteer/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode }) })
    const j = (await r.json().catch(() => ({}))) as { error?: string; clubs?: string[] }
    setBusy(false)
    if (!r.ok) return setErrors({ _form: j.error ?? 'Try again.' })
    setClubs(j.clubs ?? clubs); setUnlocked(true); started.current = Date.now()
  }
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErrors({})
    const r = await fetch('/api/pledge/volunteer/shoutout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hp: hp.current?.value ?? '', t: started.current, data: f }) })
    const j = (await r.json().catch(() => ({}))) as { errors?: Record<string, string>; error?: string }
    setBusy(false)
    if (r.status === 401) { setUnlocked(false); return setErrors({ _form: j.error ?? 'Enter the passcode again.' }) }
    if (!r.ok) return setErrors(j.errors ?? { _form: j.error ?? 'Try again.' })
    setSent(true); setF(BLANK); started.current = Date.now(); confetti()
  }

  if (!unlocked) return (
    <form className="vol__form" onSubmit={unlock}>
      {errors._form ? <p className="vol__error" role="alert">{errors._form}</p> : null}
      <label className="vol__field">Passcode<input value={passcode} onChange={(e) => setPasscode(e.target.value)} autoComplete="off" required /></label>
      <button className="ui-btn ui-btn--primary ui-btn--lg vol__submit" disabled={busy}>Continue</button>
    </form>
  )
  if (sent) return (
    <div className="vol__sent" role="status">
      <p>{SENT}</p>
      <button type="button" className="ui-btn ui-btn--primary ui-btn--lg vol__submit" onClick={() => setSent(false)}>Add another</button>
    </div>
  )
  return (
    <form className="vol__form" onSubmit={send} noValidate>
      {errors._form ? <p className="vol__error" role="alert">{errors._form}</p> : null}
      <label className="vol__field">First name<input value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} required maxLength={40} autoCapitalize="words" aria-invalid={!!errors.firstName} /></label>
      {errors.firstName ? <p className="vol__error">{errors.firstName}</p> : null}
      <label className="vol__field">City or parish<input value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} maxLength={80} /></label>
      {errors.place ? <p className="vol__error">{errors.place}</p> : null}
      <fieldset className="vol__tiers"><legend>Gift level</legend>
        {TIERS.map((t) => <label key={t} className="vol__tier"><input type="radio" name="tier" value={t} checked={f.tier === t} onChange={() => setF({ ...f, tier: t })} /><span>{TIER_LABEL[t]}</span></label>)}
      </fieldset>
      {clubs.length ? <label className="vol__field">Joined a club?<select value={f.club} onChange={(e) => setF({ ...f, club: e.target.value })}><option value="">No</option>{clubs.map((c) => <option key={c}>{c}</option>)}</select></label> : null}
      <label className="vol__check"><input type="checkbox" checked={f.anonymous} onChange={(e) => setF({ ...f, anonymous: e.target.checked })} /> {ANON_LABEL}</label>
      <label className="vol__field">Note for on air (optional)<textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={200} rows={2} /></label>
      <input ref={hp} name="website" tabIndex={-1} autoComplete="off" className="vol__hp" aria-hidden="true" />
      <button className="ui-btn ui-btn--primary ui-btn--lg vol__submit" disabled={busy}>{busy ? 'Sending…' : 'Send shout-out'}</button>
    </form>
  )
}
