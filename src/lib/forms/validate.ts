import { LIMITS, US_STATES } from './limits'
import { ADDRESS_PARTS, isInput, type FormDef, type InputField, type SubmissionRow } from './types'

/** Mailbox characters only, so the address is safe to put in a mailto: link unencoded. */
export const EMAIL_RE = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
const ZIP_RE = /^\d{5}(-\d{4})?$/
const NUMBER_RE = /^-?\d+(\.\d+)?$/
const STATE_CODES = new Set(US_STATES.map(([c]) => c))
const fmt = (n: number) => n.toLocaleString('en-US')
const MSG = {
  required: 'Please fill this in.', email: 'Please enter a valid email address.', option: 'Please choose one of the options.',
  number: 'Please enter a number.', tick: 'Please tick this box.', state: 'Please choose a state.', zip: 'Please enter a 5-digit ZIP code.',
  address: 'Please complete the address.', tooLong: (n: number) => `Please keep this under ${fmt(n)} characters.`, form: 'Something went wrong. Please try again.',
}
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown): string | null => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : v === undefined || v === null ? '' : null)

/** Server-side check of one submission against the form's current fields (spec §5). Returns the rows to store. */
export function validateAnswers(form: FormDef, raw: unknown): { ok: true; rows: SubmissionRow[] } | { ok: false; errors: Record<string, string> } {
  if (!isObj(raw)) return { ok: false, errors: { _form: MSG.form } }
  const rows: SubmissionRow[] = []
  const errors: Record<string, string> = {}
  for (const f of form.fields.filter(isInput) as InputField[]) {
    const v = raw[f.name]
    if (f.blockType === 'checkbox') {
      const on = v === true || v === 'true' || v === 'on'
      if (f.required && !on) errors[f.name] = MSG.tick
      else rows.push({ field: f.name, value: on ? 'Yes' : 'No' })
      continue
    }
    if (f.blockType === 'address') {
      const a = isObj(v) ? v : {}
      const parts = Object.fromEntries(ADDRESS_PARTS.map((p) => [p, str(a[p]) ?? ''])) as Record<(typeof ADDRESS_PARTS)[number], string>
      // The State dropdown always has a value, so "started" means any typed part.
      const started = ['street', 'line2', 'city', 'zip'].some((p) => parts[p as keyof typeof parts])
      if (!started) { if (f.required) errors[f.name] = MSG.address; continue }
      for (const p of ['street', 'city', 'zip'] as const) if (!parts[p]) errors[`${f.name}.${p}`] = MSG.required
      if (!STATE_CODES.has(parts.state)) errors[`${f.name}.state`] = MSG.state
      if (parts.zip && !ZIP_RE.test(parts.zip)) errors[`${f.name}.zip`] = MSG.zip
      for (const p of ADDRESS_PARTS) if (parts[p].length > LIMITS.addressPart) errors[`${f.name}.${p}`] = MSG.tooLong(LIMITS.addressPart)
      for (const p of ADDRESS_PARTS) if (parts[p]) rows.push({ field: `${f.name}.${p}`, value: parts[p] })
      continue
    }
    const s = str(v)
    if (s === null || (f.required && !s)) { errors[f.name] = MSG.required; continue }
    if (!s) continue
    const limit = f.blockType === 'textarea' ? LIMITS.textarea : f.blockType === 'email' ? LIMITS.email : f.blockType === 'number' ? LIMITS.number : LIMITS.text
    if (s.length > limit) { errors[f.name] = MSG.tooLong(limit); continue }
    if (f.blockType === 'email' && !EMAIL_RE.test(s)) { errors[f.name] = MSG.email; continue }
    if (f.blockType === 'number' && !NUMBER_RE.test(s)) { errors[f.name] = MSG.number; continue }
    if (f.blockType === 'select' && !(f.options ?? []).some((o) => o.value === s)) { errors[f.name] = MSG.option; continue }
    rows.push({ field: f.name, value: s })
  }
  // An address error on any part means its rows were pushed; drop the whole submission's rows on any error anyway.
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, rows }
}
