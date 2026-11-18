import { addDays, chicagoWallToUtc, hhmmToMinutes } from '@/lib/schedule/chicago'
import { EMAIL_RE } from '@/lib/forms/validate'
import { US_STATES } from '@/lib/forms/limits'
import { httpUrl } from './register'
import { LIMITS, SPONSORS } from './types'

const YMD = /^\d{4}-\d{2}-\d{2}$/
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/
const ZIP = /^\d{5}(-\d{4})?$/
const STATES = new Set(US_STATES.map(([c]) => c))
const fmt = (n: number) => n.toLocaleString('en-US')
export const MSG = {
  required: 'Please fill this in.', email: 'Please enter a valid email address.', tooLong: (n: number) => `Please keep this under ${fmt(n)} characters.`,
  url: 'Please enter a web address starting with https://', zip: 'Please enter a 5-digit ZIP code.', date: 'Please enter a date.', time: 'Please choose a time.',
  past: 'Please choose a date that hasn’t passed.', far: 'Please choose a date within the next two years.', order: 'The end can’t be before the start.', form: 'Something went wrong. Please try again.',
}
const s = (v: unknown) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim() : '')
const iso = (ymd: string, min: number) => new Date(chicagoWallToUtc(ymd, min)).toISOString()

export function textToLexical(text: string) {
  const node = { format: '', indent: 0, version: 1, direction: 'ltr' as const }
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  return { root: { type: 'root', ...node, children: paras.map((p) => ({ type: 'paragraph', ...node, textFormat: 0, textStyle: '',
    children: p.split('\n').flatMap((line, i) => [...(i ? [{ type: 'linebreak', version: 1 }] : []), { type: 'text', text: line, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }]) })) } }
}

/** Public Submit an event form → a draft Community event (spec §6). Field names match the form inputs. */
export function validateSubmission(raw: unknown, today: string) {
  if (!raw || typeof raw !== 'object') return { ok: false as const, errors: { _form: MSG.form } }
  const r = raw as Record<string, unknown>
  const v = Object.fromEntries(['firstName', 'lastName', 'email', 'title', 'location', 'address', 'city', 'state', 'zip', 'phone', 'startDate', 'endDate', 'startTime', 'endTime', 'summary', 'description', 'website'].map((k) => [k, s(r[k])]))
  const errors: Record<string, string> = {}
  const max: Record<string, number> = { title: LIMITS.title, summary: LIMITS.summary, description: LIMITS.description, phone: LIMITS.phone }
  for (const k of ['email', 'title', 'phone', 'startDate', 'endDate', 'description']) if (!v[k]) errors[k] = MSG.required
  for (const [k, val] of Object.entries(v)) if (!errors[k] && val.length > (max[k] ?? LIMITS.text)) errors[k] = MSG.tooLong(max[k] ?? LIMITS.text)
  if (!errors.email && !EMAIL_RE.test(v.email)) errors.email = MSG.email
  if (v.zip && !ZIP.test(v.zip)) errors.zip = MSG.zip
  if (v.website && !httpUrl(v.website)) errors.website = MSG.url
  for (const k of ['startDate', 'endDate']) if (!errors[k] && !YMD.test(v[k])) errors[k] = MSG.date
  for (const k of ['startTime', 'endTime']) if (v[k] && !HHMM.test(v[k])) errors[k] = MSG.time
  if (!errors.startDate && v.startDate < today) errors.startDate = MSG.past
  if (!errors.startDate && v.startDate > addDays(today, 731)) errors.startDate = MSG.far
  if (!errors.startDate && !errors.endDate && v.endDate < v.startDate) errors.endDate = MSG.order
  const allDay = !v.startTime
  let start = '', end = ''
  if (!Object.keys(errors).length) {
    if (allDay) { start = iso(v.startDate, 0); end = iso(v.endDate, 0) } else {
      const sm = hhmmToMinutes(v.startTime)
      start = iso(v.startDate, sm)
      end = v.endTime ? iso(v.endDate, hhmmToMinutes(v.endTime)) : iso(v.endDate, Math.min(sm + 60, 1439))
      if (Date.parse(end) <= Date.parse(start) && v.endTime) errors.endTime = MSG.order
    }
  }
  if (Object.keys(errors).length) return { ok: false as const, errors }
  const sponsorValues = new Set(SPONSORS.map((x) => x.value as string))
  const sponsor = Array.isArray(r.sponsor) ? [...new Set(r.sponsor.filter((x): x is string => typeof x === 'string' && sponsorValues.has(x)))] : []
  return { ok: true as const, data: {
    title: v.title, kind: 'community', status: 'draft', source: 'submission', repeat: 'none', allDay, start, end,
    location: v.location, address: v.address, city: v.city, state: STATES.has(v.state.toUpperCase()) ? v.state.toUpperCase() : 'LA', zip: v.zip,
    summary: v.summary, description: textToLexical(v.description), registrationUrl: v.website ? httpUrl(v.website) : null,
    emailStatus: 'pending', emailAttempts: 0,
    submitter: { firstName: v.firstName, lastName: v.lastName, email: v.email, phone: v.phone, sponsor, submittedAt: new Date().toISOString() },
  } }
}
