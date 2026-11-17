'use client'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import type { Width } from '@/lib/blocks/schema'
import type { PublicField, PublicForm } from '@/lib/forms/types'
import { COUNTER_AT, DEFAULT_STATE, LIMITS, US_STATES } from '@/lib/forms/limits'
import { Block } from './Block'
import './form.css'

type Errors = Record<string, string>
const limitOf = (t: string) => (t === 'textarea' ? LIMITS.textarea : t === 'email' ? LIMITS.email : t === 'number' ? LIMITS.number : LIMITS.text)

export function FormBlock({ pick, def, heading, width, editing }: { pick?: { id: number; title: string } | null; def?: PublicForm | null; heading?: string; width?: Width; editing?: boolean }) {
  if (editing) return <Block width={width}><p className="blk-placeholder">{pick ? `The “${pick.title}” form appears here on the live page.` : 'Choose a form in the panel on the right.'}</p></Block>
  if (!def) return null
  return <Block width={width} className="blk-form">{heading ? <h2>{heading}</h2> : null}<LiveForm def={def} /></Block>
}

function LiveForm({ def }: { def: PublicForm }) {
  const [errors, setErrors] = useState<Errors>({})
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle')
  const [lengths, setLengths] = useState<Record<string, number>>({})
  const mounted = useRef(0)
  const thanks = useRef<HTMLDivElement>(null)
  useEffect(() => { mounted.current = Date.now() }, [])
  useEffect(() => { if (state === 'done') thanks.current?.focus() }, [state])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const data: Record<string, unknown> = {}
    for (const f of def.fields) {
      if (f.blockType === 'message') continue
      if (f.blockType === 'checkbox') data[f.name] = fd.get(f.name) === 'on'
      else if (f.blockType === 'address') data[f.name] = Object.fromEntries(['street', 'line2', 'city', 'state', 'zip'].map((p) => [p, String(fd.get(`${f.name}.${p}`) ?? '')]))
      else data[f.name] = String(fd.get(f.name) ?? '')
    }
    setState('sending')
    try {
      const res = await fetch('/api/form-submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ formId: def.id, data, hp: String(fd.get('company_website') ?? ''), t: mounted.current }) })
      if (res.ok) { setState('done'); return }
      const body = (await res.json().catch(() => ({}))) as { errors?: Errors; error?: string }
      if (res.status === 400 && body.errors) {
        setErrors(body.errors); setState('idle')
        const first = Object.keys(body.errors)[0]
        document.getElementById(`f${def.id}-${first.replace('.', '-')}`)?.focus()
        return
      }
      setState('failed')
    } catch { setState('failed') }
  }

  if (state === 'done') return <div ref={thanks} tabIndex={-1} role="status" className="blk-form__thanks" dangerouslySetInnerHTML={{ __html: def.thankYouHtml }} />
  const id = (name: string) => `f${def.id}-${name.replace('.', '-')}`
  const err = (name: string) => errors[name] ? <p className="blk-form__error" id={`${id(name)}-err`}>{errors[name]}</p> : null
  const described = (name: string) => (errors[name] ? `${id(name)}-err` : undefined)
  const counter = (f: PublicField & { name: string }) => {
    const n = lengths[f.name] ?? 0
    const max = limitOf(f.blockType)
    return n > max * COUNTER_AT ? <p className="blk-form__count" aria-live="polite">{n.toLocaleString()} / {max.toLocaleString()}</p> : null
  }
  const track = (name: string) => (e: { currentTarget: { value: string } }) => {
    const n = e.currentTarget.value.length // read now: currentTarget is cleared once the handler returns
    setLengths((l) => ({ ...l, [name]: n }))
  }

  return (
    <form className="blk-form__form" noValidate={false} onSubmit={onSubmit}>
      {errors._form ? <p className="blk-form__error" role="alert">{errors._form}</p> : null}
      {/* Honeypot: hidden from people and screen readers; bots fill it. */}
      <div className="blk-form__hp" aria-hidden="true"><label>Company website<input name="company_website" tabIndex={-1} autoComplete="off" /></label></div>
      {def.fields.map((f, i) => {
        if (f.blockType === 'message') return <div key={i} className="blk-form__message" dangerouslySetInnerHTML={{ __html: f.html }} />
        const label = <>{f.label || f.name}{f.required ? <span className="blk-form__req" aria-hidden="true"> *</span> : null}</>
        const common = { id: id(f.name), name: f.name, required: !!f.required, 'aria-invalid': !!errors[f.name] || undefined, 'aria-describedby': described(f.name) }
        // Width applies from 700px up (form.css reads --w); phones always get full-width fields.
        const style = f.width ? ({ '--w': `${f.width}%` } as CSSProperties) : undefined
        switch (f.blockType) {
          case 'textarea':
            return <div key={i} className="blk-form__field" style={style}><label htmlFor={common.id}>{label}</label><textarea {...common} rows={6} maxLength={LIMITS.textarea} onInput={track(f.name)} />{counter(f)}{err(f.name)}</div>
          case 'select':
            return <div key={i} className="blk-form__field" style={style}><label htmlFor={common.id}>{label}</label><select {...common} defaultValue={f.defaultValue ?? ''}><option value="">Choose…</option>{(f.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>{err(f.name)}</div>
          case 'checkbox':
            return <div key={i} className="blk-form__field blk-form__field--check" style={style}><input type="checkbox" {...common} defaultChecked={!!f.defaultValue} /><label htmlFor={common.id}>{label}</label>{err(f.name)}</div>
          case 'address':
            return (
              <fieldset key={i} className="blk-form__address" aria-describedby={described(f.name)}>
                <legend>{label}</legend>{err(f.name)}
                {(['street', 'line2', 'city'] as const).map((p) => (
                  <div key={p} className={`blk-form__field blk-form__a-${p}`}><label htmlFor={id(`${f.name}.${p}`)}>{p === 'street' ? 'Street address' : p === 'line2' ? 'Apt, suite (optional)' : 'City'}</label>
                    <input id={id(`${f.name}.${p}`)} name={`${f.name}.${p}`} autoComplete={p === 'street' ? 'address-line1' : p === 'line2' ? 'address-line2' : 'address-level2'} maxLength={LIMITS.addressPart} aria-invalid={!!errors[`${f.name}.${p}`] || undefined} aria-describedby={described(`${f.name}.${p}`)} />{err(`${f.name}.${p}`)}</div>
                ))}
                <div className="blk-form__field blk-form__a-state"><label htmlFor={id(`${f.name}.state`)}>State</label>
                  <select id={id(`${f.name}.state`)} name={`${f.name}.state`} defaultValue={DEFAULT_STATE} autoComplete="address-level1">{US_STATES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>{err(`${f.name}.state`)}</div>
                <div className="blk-form__field blk-form__a-zip"><label htmlFor={id(`${f.name}.zip`)}>ZIP</label>
                  <input id={id(`${f.name}.zip`)} name={`${f.name}.zip`} inputMode="numeric" autoComplete="postal-code" maxLength={10} aria-invalid={!!errors[`${f.name}.zip`] || undefined} aria-describedby={described(`${f.name}.zip`)} />{err(`${f.name}.zip`)}</div>
              </fieldset>
            )
          default: {
            const type = f.blockType === 'email' ? 'email' : f.blockType === 'number' ? 'text' : 'text'
            const extra = f.blockType === 'email' ? { autoComplete: 'email' } : f.blockType === 'number' ? { inputMode: 'decimal' as const } : f.name.toLowerCase() === 'name' ? { autoComplete: 'name' } : f.name.toLowerCase() === 'phone' ? { autoComplete: 'tel', type: 'tel' } : {}
            return <div key={i} className="blk-form__field" style={style}><label htmlFor={common.id}>{label}</label><input type={type} {...common} {...extra} defaultValue={f.defaultValue ?? ''} maxLength={limitOf(f.blockType)} onInput={track(f.name)} />{counter(f)}{err(f.name)}</div>
          }
        }
      })}
      {state === 'failed' ? <p className="blk-form__error" role="alert">Sorry — that didn’t send. Please try again{def.contactPhone ? ` or call ${def.contactPhone}` : ''}.</p> : null}
      <button type="submit" className="btn btn--brand blk-form__send" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : def.submitLabel}</button>
    </form>
  )
}
