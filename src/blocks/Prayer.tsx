'use client'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { Width } from '@/lib/blocks/schema'
import { ANON_HINT, DEFAULT_DISPLAY, DISPLAY_CHOICES, KEEP_PRIVATE_LABEL, LIMITS, THANK_YOU } from '@/lib/prayer/types'
import { relativeTime } from '@/lib/staff/time'
import { Block } from './Block'
import './form.css'
import './prayer.css'

type Recent = { name: string; at: string }

export function PrayerBlock({ heading, width, editing }: { heading?: string; width?: Width; editing?: boolean }) {
  if (editing) return <Block width={width}><p className="blk-placeholder">The prayer request form and recent intentions appear here on the live page.</p></Block>
  return <Block width={width} className="blk-prayer">{heading ? <h2>{heading}</h2> : null}<div className="blk-prayer__grid"><PrayerForm /><RecentList /></div></Block>
}

function RecentList() {
  const headId = `${useId()}-recent-h`
  const [items, setItems] = useState<Recent[] | null>(null)
  const [now, setNow] = useState(0)
  useEffect(() => {
    let live = true
    fetch('/api/prayer/recent').then((r) => (r.ok ? r.json() : { items: [] })).then((b: { items?: Recent[] }) => { if (live) { setItems(b.items ?? []); setNow(Date.now()) } }).catch(() => live && setItems([]))
    return () => { live = false }
  }, [])
  return (
    <section className="blk-prayer__recent" aria-labelledby={headId}>
      <h3 id={headId}>Recent intentions</h3>
      {items === null ? null : items.length === 0 ? <p className="blk-prayer__empty">Be the first to ask for prayer this week.</p> : (
        <ul>{items.map((i, k) => <li key={k}><span>{i.name}</span> · <time dateTime={i.at}>{relativeTime(i.at, now)}</time></li>)}</ul>
      )}
    </section>
  )
}

function PrayerForm() {
  const uid = useId()
  const fid = (k: string) => `${uid}-${k}`
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle')
  const [len, setLen] = useState(0)
  const [display, setDisplay] = useState<string>(DEFAULT_DISPLAY)
  const mounted = useRef(0)
  const thanks = useRef<HTMLParagraphElement>(null)
  useEffect(() => { mounted.current = Date.now() }, [])
  useEffect(() => { if (state === 'done') thanks.current?.focus() }, [state])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const data = { firstName: String(fd.get('firstName') ?? ''), lastName: String(fd.get('lastName') ?? ''), display: String(fd.get('display') ?? DEFAULT_DISPLAY), intention: String(fd.get('intention') ?? ''), keepPrivate: fd.get('display') === 'anonymous' && fd.get('keepPrivate') === 'on' }
    setState('sending')
    setErrors({})
    try {
      const res = await fetch('/api/prayer/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data, hp: String(fd.get('company_website') ?? ''), t: mounted.current }) })
      if (res.ok) { setState('done'); return }
      const body = (await res.json().catch(() => ({}))) as { errors?: Record<string, string>; error?: string }
      if (res.status === 400 && body.errors) {
        setErrors(body.errors); setState('idle')
        document.getElementById(fid(Object.keys(body.errors)[0]))?.focus()
        return
      }
      setErrors({ _form: body.error ?? 'Something went wrong. Please try again.' }); setState('idle')
    } catch { setState('failed') }
  }

  if (state === 'done') return <p ref={thanks} tabIndex={-1} role="status" className="blk-form__thanks">{THANK_YOU}</p>
  const err = (k: string) => (errors[k] ? <p className="blk-form__error" id={`${fid(k)}-err`}>{errors[k]}</p> : null)
  const aria = (k: string) => ({ id: fid(k), 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? `${fid(k)}-err` : undefined })
  return (
    <form className="blk-form__form blk-prayer__form" onSubmit={onSubmit}>
      {errors._form ? <p className="blk-form__error" role="alert">{errors._form}</p> : null}
      {state === 'failed' ? <p className="blk-form__error" role="alert">We couldn’t send that. Please check your connection and try again.</p> : null}
      <div className="blk-form__hp" aria-hidden="true"><label>Company website<input name="company_website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="blk-form__field" style={{ '--w': '50%' } as React.CSSProperties}><label htmlFor={fid('firstName')}>First name</label><input name="firstName" maxLength={LIMITS.name} autoComplete="given-name" {...aria('firstName')} />{err('firstName')}</div>
      <div className="blk-form__field" style={{ '--w': '50%' } as React.CSSProperties}><label htmlFor={fid('lastName')}>Last name</label><input name="lastName" maxLength={LIMITS.name} autoComplete="family-name" {...aria('lastName')} />{err('lastName')}</div>
      <div className="blk-form__field"><label htmlFor={fid('intention')}>Prayer request<span className="blk-form__req" aria-hidden="true"> *</span></label>
        <textarea name="intention" required rows={6} maxLength={LIMITS.intention} onInput={(e) => setLen(e.currentTarget.value.length)} {...aria('intention')} />
        {len > LIMITS.intention * 0.8 ? <p className="blk-form__count" aria-live="polite">{len.toLocaleString()} / {LIMITS.intention.toLocaleString()}</p> : null}
        {err('intention')}</div>
      <div className="blk-form__field blk-prayer__display"><label htmlFor={fid('display')}>How should we show your name in the list?</label>
        <select id={fid('display')} name="display" defaultValue={DEFAULT_DISPLAY} onChange={(e) => setDisplay(e.currentTarget.value as typeof display)}>
          {DISPLAY_CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        {display === 'anonymous' ? (
          <div className="blk-prayer__private">
            <p className="blk-prayer__note" id={fid('anon-hint')}>{ANON_HINT}</p>
            <label><input type="checkbox" name="keepPrivate" aria-describedby={fid('anon-hint')} /> {KEEP_PRIVATE_LABEL}</label>
          </div>
        ) : null}
        <p className="blk-prayer__note">Your request itself is never shown on the website. Names appear after our staff review them.</p>
      </div>
      <button type="submit" className="blk-form__send ui-btn ui-btn--primary" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send Intention'}</button>
    </form>
  )
}
