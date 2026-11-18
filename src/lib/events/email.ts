import { oneLine } from '@/lib/forms/email'
import { EMAIL_RE } from '@/lib/forms/validate'
import { formatChicagoTime, chicagoParts } from '@/lib/schedule/chicago'
import { SPONSORS, type EventDoc } from './types'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const dayFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
const when = (e: EventDoc) => {
  const s = Date.parse(e.start), en = Date.parse(e.end)
  const sameDay = chicagoParts(s).ymd === chicagoParts(en).ymd
  if (e.allDay) return sameDay ? `${dayFmt.format(s)} (all day)` : `${dayFmt.format(s)} – ${dayFmt.format(en)} (all day)`
  return sameDay ? `${dayFmt.format(s)}, ${formatChicagoTime(s)} – ${formatChicagoTime(en)}` : `${dayFmt.format(s)} ${formatChicagoTime(s)} – ${dayFmt.format(en)} ${formatChicagoTime(en)}`
}
const plain = (d: unknown): string => {
  const out: string[] = []
  const walk = (n: { type?: string; text?: string; children?: unknown[] }) => { if (n.type === 'text') out.push(n.text ?? ''); if (n.type === 'linebreak') out.push('\n'); for (const c of n.children ?? []) walk(c as never); if (n.type === 'paragraph') out.push('\n\n') }
  if (d && typeof d === 'object' && 'root' in d) walk((d as { root: never }).root)
  return out.join('').trim()
}

/** The one email for a submission (Plan 3 rules). null when nobody is set to get it. */
export function composeEventEmail(i: { event: EventDoc; recipients: string[]; siteUrl?: string }) {
  const to = [...new Set(i.recipients.map((e) => e.trim().toLowerCase()).filter((e) => e && EMAIL_RE.test(e)))]
  if (!to.length) return null
  const e = i.event
  const who = e.submitter ?? {}
  const name = [who.firstName, who.lastName].filter(Boolean).join(' ') || 'the submitter'
  const subject = oneLine(`Event submission #${e.id} — ${e.title}`)
  const review = i.siteUrl ? `${i.siteUrl.replace(/\/$/, '')}/admin/collections/events/${e.id}` : null
  const sponsor = (who.sponsor ?? []).map((v) => SPONSORS.find((x) => x.value === v)?.label ?? v).join(', ')
  const rows: [string, string][] = [
    ['Event', e.title], ['When', when(e)], ['Where', [e.location, e.city, e.state, e.zip].filter(Boolean).join(', ')], ['Summary', e.summary ?? ''],
    ['Description', plain(e.description)], ['Link', e.registrationUrl ?? ''], ['Submitted by', name], ['Email', who.email ?? ''], ['Phone', who.phone ?? ''], ['Sponsor', sponsor],
  ].filter(([, v]) => v) as [string, string][]
  const btn = 'display:inline-block;padding:12px 20px;background:#3954a5;color:#ffffff;border-radius:6px;font-weight:700;text-decoration:none;margin-right:8px'
  const reply = who.email && EMAIL_RE.test(who.email) ? `<a href="mailto:${who.email}?subject=${encodeURIComponent(`Re: ${subject}`)}" style="${btn}">Reply to ${esc(name)}</a>` : ''
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.45;color:#121c34"><p>${reply}${review ? `<a href="${esc(review)}" style="${btn}">Review the draft</a>` : ''}</p>`
    + `<table cellspacing="0" cellpadding="0">${rows.map(([k, v]) => `<tr><th align="left" valign="top" style="padding:6px 12px 6px 0;color:#555">${esc(k)}</th><td style="padding:6px 0">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>`
    + `<p style="color:#777;font-size:13px">It’s saved as a draft. Reply all to share a note with the others — it won’t go to ${esc(name)}.</p></div>`
  const text = [who.email ? `Reply to ${name}: ${who.email}` : '', review ? `Review the draft: ${review}` : '', '', ...rows.map(([k, v]) => `${k}: ${v}`)].join('\n').trim()
  return { to, replyTo: to, subject, html, text }
}
