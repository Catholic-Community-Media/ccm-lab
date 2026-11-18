import { emailSubject, oneLine } from './email'
import { formatAddress, rowValue, submitter } from './submitter'
import { ADDRESS_PARTS, isInput, type EmailStatus, type FormDef, type StoredSubmission } from './types'

export type SheetColumn = { key: string; label: string; kind: 'value' | 'address'; removed?: boolean }
export type SheetRow = { id: number; createdAt: string; cells: Record<string, string>; raw: Record<string, string>; emailStatus: EmailStatus; emailError: string | null; name: string; replyHref: string | null }
export type Sheet = { columns: SheetColumn[]; rows: SheetRow[] }

const DATE_FMT = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
export const chicagoDateLabel = (iso: string) => DATE_FMT.format(new Date(iso)).replace(/[\u202f\u00a0]/g, ' ')

/** The Responses spreadsheet (spec §6): current fields in order, then any answers to fields since removed. */
export function buildSheet(form: FormDef, subs: StoredSubmission[]): Sheet {
  const inputs = form.fields.filter(isInput)
  const columns: SheetColumn[] = inputs.map((f) => ({ key: f.name, label: f.label || f.name, kind: f.blockType === 'address' ? 'address' : 'value' }))
  const known = new Set(inputs.flatMap((f) => (f.blockType === 'address' ? ADDRESS_PARTS.map((p) => `${f.name}.${p}`) : [f.name])))
  const removed = [...new Set(subs.flatMap((s) => (s.submissionData ?? []).map((r) => r.field)).filter((k) => !known.has(k)))]
  for (const key of removed) columns.push({ key, label: `(removed) ${key}`, kind: 'value', removed: true })
  const rows = subs.map((s): SheetRow => {
    const data = s.submissionData ?? []
    const who = submitter(form, data)
    const subject = oneLine(emailSubject(form, data, s.id))
    return {
      id: s.id, createdAt: s.createdAt, emailStatus: (s.emailStatus ?? 'pending') as EmailStatus, emailError: s.emailError ?? null, name: who.name,
      replyHref: who.email ? `mailto:${who.email}?subject=${encodeURIComponent(`Re: ${subject}`)}` : null,
      raw: Object.fromEntries(data.map((r) => [r.field, r.value])),
      cells: Object.fromEntries(columns.map((c) => [c.key, c.kind === 'address' ? formatAddress(data, c.key) : rowValue(data, c.key)])),
    }
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { columns, rows }
}

export function filterSort(sheet: Sheet, q: string, sort: { key: string; dir: 'asc' | 'desc' }): Sheet {
  const needle = q.trim().toLowerCase()
  const rows = needle ? sheet.rows.filter((r) => Object.values(r.cells).some((v) => v.toLowerCase().includes(needle))) : [...sheet.rows]
  const val = (r: SheetRow) => (sort.key === 'date' ? r.createdAt : r.cells[sort.key] ?? '')
  rows.sort((a, b) => val(a).localeCompare(val(b), 'en', { numeric: true, sensitivity: 'base' }) * (sort.dir === 'asc' ? 1 : -1))
  return { columns: sheet.columns, rows }
}
