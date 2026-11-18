'use client'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { COUNTER_AT, DEFAULT_STATE, US_STATES } from '@/lib/forms/limits'
import { COPY, LIMITS, MAX_UPLOAD_BYTES, SPONSORS } from '@/lib/events/types'
import '@/blocks/form.css'

type Errors = Record<string, string>
const SIZE_MSG = 'Please choose a file under 10 MB.'
const half = { '--w': '50%' } as CSSProperties
const third = { '--w': '33%' } as CSSProperties

/** Public Submit an event form (spec §6): posts multipart to /api/event-calendar/submit; the server makes a draft. */
export function SubmitEventForm({ today }: { today: string }) {
  const [errors, setErrors] = useState<Errors>({})
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed' | 'busy'>('idle')
  const [lengths, setLengths] = useState<Record<string, number>>({})
  const [startDate, setStartDate] = useState('')
  const mounted = useRef(0)
  const thanks = useRef<HTMLDivElement>(null)
  useEffect(() => { mounted.current = Date.now() }, [])
  useEffect(() => { if (state === 'done') thanks.current?.focus() }, [state])

  const id = (n: string) => `ev-${n}`
  const err = (n: string) => (errors[n] ? <p className="blk-form__error" id={`${id(n)}-err`}>{errors[n]}</p> : null)
  const common = (n: string, required = false) => ({ id: id(n), name: n, required, 'aria-invalid': !!errors[n] || undefined, 'aria-describedby': errors[n] ? `${id(n)}-err` : undefined })
  const track = (n: string) => (e: { currentTarget: { value: string } }) => { const len = e.currentTarget.value.length; setLengths((l) => ({ ...l, [n]: len })) }
  const counter = (n: string, max: number) => ((lengths[n] ?? 0) > max * COUNTER_AT ? <p className="blk-form__count" aria-live="polite">{(lengths[n] ?? 0).toLocaleString()} / {max.toLocaleString()}</p> : null)
  const label = (n: string, text: string, required = false): ReactNode => <label htmlFor={id(n)}>{text}{required ? <span className="blk-form__req" aria-hidden="true"> *</span> : null}</label>
  const text = (n: string, t: string, o: { required?: boolean; max?: number; type?: string; style?: CSSProperties; extra?: Record<string, unknown> } = {}) => (
    <div className="blk-form__field" style={o.style}>
      {label(n, t, o.required)}
      <input type={o.type ?? 'text'} {...common(n, o.required)} maxLength={o.max ?? LIMITS.text} onInput={track(n)} {...o.extra} />
      {o.max ? counter(n, o.max) : null}{err(n)}
    </div>
  )

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const file = fd.get('file')
    if (file instanceof File && file.size > MAX_UPLOAD_BYTES) { setErrors({ file: SIZE_MSG }); document.getElementById(id('file'))?.focus(); return }
    const data: Record<string, unknown> = {}
    for (const n of ['firstName', 'lastName', 'email', 'title', 'location', 'address', 'city', 'state', 'zip', 'phone', 'startDate', 'endDate', 'startTime', 'endTime', 'summary', 'description', 'website']) data[n] = String(fd.get(n) ?? '')
    data.sponsor = fd.getAll('sponsor').map(String)
    const body = new FormData()
    body.set('_payload', JSON.stringify({ data, hp: String(fd.get('company_website') ?? ''), t: mounted.current }))
    if (file instanceof File && file.size > 0) body.set('file', file)
    setState('sending')
    try {
      const res = await fetch('/api/event-calendar/submit', { method: 'POST', body })
      if (res.ok) { setState('done'); return }
      if (res.status === 429) { setState('busy'); return }
      const out = (await res.json().catch(() => ({}))) as { errors?: Errors }
      if (res.status === 400 && out.errors) {
        setErrors(out.errors); setState('idle')
        const first = Object.keys(out.errors)[0]
        document.getElementById(id(first))?.focus()
        return
      }
      setState('failed')
    } catch { setState('failed') }
  }

  if (state === 'done') return <div ref={thanks} tabIndex={-1} role="status" className="blk-form__thanks"><p>{COPY.thanks}</p></div>
  return (
    <form className="blk-form__form" onSubmit={onSubmit}>
      {errors._form ? <p className="blk-form__error" role="alert">{errors._form}</p> : null}
      <div className="blk-form__hp" aria-hidden="true"><label>Company website<input name="company_website" tabIndex={-1} autoComplete="off" /></label></div>
      {text('firstName', 'First name', { style: half, extra: { autoComplete: 'given-name' } })}
      {text('lastName', 'Last name', { style: half, extra: { autoComplete: 'family-name' } })}
      {text('email', 'Email', { required: true, type: 'email', extra: { autoComplete: 'email' } })}
      {text('title', 'Event title', { required: true, max: LIMITS.title })}
      {text('location', 'Place (church, hall…)')}
      {text('address', 'Street address', { extra: { autoComplete: 'street-address' } })}
      {text('city', 'City', { style: third })}
      <div className="blk-form__field" style={third}>
        {label('state', 'State')}
        <select {...common('state')} defaultValue={DEFAULT_STATE}>{US_STATES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>{err('state')}
      </div>
      {text('zip', 'Zip', { style: third, max: 10, extra: { inputMode: 'numeric', autoComplete: 'postal-code' } })}
      {text('phone', 'Phone', { required: true, type: 'tel', max: LIMITS.phone, extra: { autoComplete: 'tel' } })}
      <fieldset className="blk-form__address">
        <legend>Sponsor</legend>
        {SPONSORS.map((s) => (
          <div key={s.value} className="blk-form__field blk-form__field--check">
            <input type="checkbox" id={id(`sponsor-${s.value}`)} name="sponsor" value={s.value} /><label htmlFor={id(`sponsor-${s.value}`)}>{s.label}</label>
          </div>
        ))}
      </fieldset>
      <div className="blk-form__field" style={half}>
        {label('startDate', 'Start date', true)}
        <input type="date" {...common('startDate', true)} min={today} onChange={(e) => setStartDate(e.currentTarget.value)} />{err('startDate')}
      </div>
      <div className="blk-form__field" style={half}>
        {label('endDate', 'End date', true)}
        <input type="date" {...common('endDate', true)} min={startDate || today} />{err('endDate')}
      </div>
      <div className="blk-form__field" style={half}>
        {label('startTime', 'Start time')}
        <input type="time" {...common('startTime')} step={900} />{err('startTime')}
      </div>
      <div className="blk-form__field" style={half}>
        {label('endTime', 'End time')}
        <input type="time" {...common('endTime')} step={900} />{err('endTime')}
      </div>
      <p className="blk-form__hint">Leave the times empty for an all-day event.</p>
      <div className="blk-form__field">
        {label('summary', 'Event summary')}
        <textarea {...common('summary')} rows={3} maxLength={LIMITS.summary} onInput={track('summary')} />{counter('summary', LIMITS.summary)}{err('summary')}
      </div>
      <div className="blk-form__field">
        {label('description', 'Full event description', true)}
        <textarea {...common('description', true)} rows={8} maxLength={LIMITS.description} onInput={track('description')} />{counter('description', LIMITS.description)}{err('description')}
      </div>
      {text('website', 'Website / registration link', { type: 'url', extra: { placeholder: 'https://', autoComplete: 'url' } })}
      <div className="blk-form__field">
        {label('file', 'Image or flyer')}
        <input type="file" {...common('file')} accept="image/jpeg,image/png,image/webp,application/pdf" aria-describedby={errors.file ? `${id('file')}-err ${id('file')}-hint` : `${id('file')}-hint`} />
        <p className="blk-form__hint" id={`${id('file')}-hint`}>Optional. JPEG, PNG, WebP or PDF, up to 10 MB.</p>{err('file')}
      </div>
      <p className="blk-form__note">{COPY.formNote}</p>
      {state === 'busy' ? <p className="blk-form__error" role="alert">Please try again in a few minutes.</p> : null}
      {state === 'failed' ? <p className="blk-form__error" role="alert">Sorry — that didn’t send. Please try again.</p> : null}
      <button type="submit" className="btn btn--brand blk-form__send" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Submit event'}</button>
    </form>
  )
}
