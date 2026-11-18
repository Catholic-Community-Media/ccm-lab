import { oneLine } from '@/lib/forms/email'
import { displayName } from './displayName'
import { DISPLAY_CHOICES, type Intention } from './types'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const para = (s: string) => esc(s).replace(/\n/g, '<br>')
const when = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const fmt = (iso: string) => when.format(new Date(iso)).replace(/[  ]/g, ' ')
const fullName = (i: Intention) => [i.firstName, i.lastName].filter(Boolean).join(' ') || '(no name given)'
const choiceLabel = (i: Intention) => DISPLAY_CHOICES.find((c) => c.value === i.display)?.label ?? ''
const BTN = 'display:inline-block;padding:12px 18px;background:#3954a5;color:#fff;text-decoration:none;border-radius:6px;font-weight:600'

export function composeIntentionEmail({ intention: i, approveUrl }: { intention: Intention; approveUrl: string | null }) {
  const shown = displayName(i)
  const subject = oneLine(`Prayer intention #${i.id} — ${shown}`)
  const lines = [fullName(i), `Shown as: ${shown} (${choiceLabel(i)})`, `Received: ${fmt(i.createdAt)}`, '', i.intention]
  if (approveUrl) lines.push('', `Approve name for the list: ${approveUrl}`)
  const html = [
    `<p><strong>${esc(fullName(i))}</strong><br>Shown as: ${esc(shown)} (${esc(choiceLabel(i))})<br>Received: ${esc(fmt(i.createdAt))}</p>`,
    `<p style="font-size:16px;line-height:1.5">${para(i.intention)}</p>`,
    approveUrl ? `<p><a href="${esc(approveUrl)}" style="${BTN}">Approve name for the list</a></p>` : '',
  ].join('')
  return { subject, html, text: lines.join('\n') }
}

const dayFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric' })
export const digestTitle = (to: number) => dayFmt.format(new Date(to)).replace(',', '')

export function composeDigest({ rows, title }: { rows: Intention[]; title: string }) {
  const list = [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const subject = oneLine(`Prayer intentions — ${title} (${list.length})`)
  const text = list.map((i) => `${displayName(i)} — ${fullName(i)} · ${fmt(i.createdAt)}\n${i.intention}`).join('\n\n')
  const html = list.map((i) => `<p><strong>${esc(displayName(i))}</strong> — ${esc(fullName(i))} · ${esc(fmt(i.createdAt))}<br>${para(i.intention)}</p>`).join('')
  return { subject, html: `<h2 style="font-family:sans-serif">Prayer intentions · ${esc(title)}</h2>${html}`, text }
}
