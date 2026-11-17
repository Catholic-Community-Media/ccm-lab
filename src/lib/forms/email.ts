import { formatAddress, rowValue, submitter } from './submitter'
import { EMAIL_RE } from './validate'
import { isInput, type FormDef, type SubmissionRow } from './types'

export type ComposedEmail = { to: string[]; replyTo: string[]; subject: string; html: string; text: string }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').replace(/\s{2,}/g, ' ').trim()

export const responsesHref = (formId: number, submissionId?: number) =>
  `/admin/forms/responses?form=${formId}${submissionId != null ? `&open=${submissionId}` : ''}`

/** `[CCM <form>] <name> — <subject> (#id)`, before header sanitising. */
export function emailSubject(form: FormDef, rows: SubmissionRow[], id: number): string {
  const who = submitter(form, rows)
  return `[CCM ${form.title}] ${who.name} — ${who.subject} (#${id})`
}

/** The one email for a submission (spec §4). null when the form has no recipients. */
export function composeEmail(i: { form: FormDef; rows: SubmissionRow[]; id: number; siteUrl?: string }): ComposedEmail | null {
  const to = (i.form.recipients ?? []).map((r) => r.email.trim()).filter((e) => e && !/[\r\n]/.test(e) && EMAIL_RE.test(e))
  if (to.length === 0) return null
  const who = submitter(i.form, i.rows)
  const subject = oneLine(emailSubject(i.form, i.rows, i.id))
  const lines = i.form.fields.filter(isInput).flatMap((f) => {
    const value = f.blockType === 'address' ? formatAddress(i.rows, f.name) : rowValue(i.rows, f.name)
    return value ? [{ label: f.label || f.name, value }] : []
  })
  const link = i.siteUrl ? `${i.siteUrl.replace(/\/$/, '')}${responsesHref(i.form.id, i.id)}` : null
  const reply = who.email
    ? `<p><a href="mailto:${who.email}?subject=${encodeURIComponent(`Re: ${subject}`)}" style="display:inline-block;padding:12px 20px;background:#3954a5;color:#ffffff;border-radius:6px;font-weight:700;text-decoration:none">Reply to ${esc(who.name)}</a></p><p>${esc(who.email)}</p>`
    : '<p>No email address given.</p>'
  const rowsHtml = lines.map((l) => `<tr><th align="left" valign="top" style="padding:6px 12px 6px 0;color:#555">${esc(l.label)}</th><td style="padding:6px 0">${esc(l.value).replace(/\r?\n/g, '<br>')}</td></tr>`).join('')
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.45;color:#121c34">${reply}<table cellspacing="0" cellpadding="0">${rowsHtml}</table>${
    link ? `<p style="margin-top:20px"><a href="${esc(link)}">See all responses to ${esc(i.form.title)}</a></p>` : ''}<p style="color:#777;font-size:13px">Reply all to share a note with the others on this form — it won't go to ${esc(who.name)}.</p></div>`
  const text = [
    who.email ? `Reply to ${who.name}: ${who.email}` : 'No email address given.',
    '',
    ...lines.map((l) => `${l.label}: ${l.value}`),
    ...(link ? ['', `All responses: ${link}`] : []),
  ].join('\n')
  return { to, replyTo: to, subject, html, text }
}
