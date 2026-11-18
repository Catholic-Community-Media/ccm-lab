// src/lib/forms/submitter.ts
import { isInput, type FormDef, type SubmissionRow } from './types'

export const rowValue = (rows: SubmissionRow[], key: string): string => rows.find((r) => r.field === key)?.value ?? ''
const SUBJECT_WORDS = 8

/** "1 Main St, Apt 4, Baton Rouge, LA 70801" from an Address field's stored parts ("" when none). */
export function formatAddress(rows: SubmissionRow[], name: string): string {
  const v = (p: string) => rowValue(rows, `${name}.${p}`)
  const cityLine = [v('city'), [v('state'), v('zip')].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  return [v('street'), v('line2'), cityLine].filter(Boolean).join(', ')
}

/** Who sent it, by convention (spec §3): no field mapping for staff to set up. */
export function submitter(form: FormDef, rows: SubmissionRow[]): { name: string; email: string | null; subject: string } {
  const inputs = form.fields.filter(isInput)
  const byName = (n: string) => inputs.find((f) => f.name.toLowerCase() === n)
  const nameField = byName('name') ?? inputs.find((f) => f.blockType === 'text')
  const emailField = inputs.find((f) => f.blockType === 'email')
  const subjectField = byName('subject')
  const name = (nameField && rowValue(rows, nameField.name)) || 'Someone'
  const email = (emailField && rowValue(rows, emailField.name)) || null
  let subject = subjectField ? rowValue(rows, subjectField.name) : ''
  if (!subject) {
    const texts = inputs.filter((f) => (f.blockType === 'text' || f.blockType === 'textarea') && f !== nameField).map((f) => rowValue(rows, f.name)).filter(Boolean)
    const longest = texts.sort((a, b) => b.length - a.length)[0] ?? ''
    const words = longest.split(/\s+/).filter(Boolean)
    subject = words.length > SUBJECT_WORDS ? `${words.slice(0, SUBJECT_WORDS).join(' ')}…` : words.join(' ')
  }
  return { name, email, subject: subject || form.title }
}
