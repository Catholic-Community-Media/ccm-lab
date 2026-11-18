import type { Payload } from 'payload'
import { smtpConfigured } from '@/lib/forms/plugin'
import type { EmailStatus } from '@/lib/forms/types'
import { dailyWindow } from './daily'
import { composeDigest, composeIntentionEmail, digestTitle } from './email'
import { recipientsFor } from './recipients'
import { KEEP_DAYS, type Intention, type PrayerSettings } from './types'
import { intentionsToXlsx } from './xlsx'

type Env = Record<string, string | undefined>
const RETRY_AFTER_MS = 60_000
const base = { overrideAccess: true, depth: 0 } as const
const errText = (e: unknown) => String((e as Error)?.message ?? e).slice(0, 300)
const settingsOf = (payload: Payload) => payload.findGlobal({ slug: 'prayerSettings', ...base }) as Promise<PrayerSettings>

/** Lower-cased emails (of those given) that belong to admin/editor users: they get the Approve button. */
export async function staffEmails(payload: Payload, emails: string[]): Promise<Set<string>> {
  if (!emails.length) return new Set()
  const { docs } = await payload.find({ collection: 'users', ...base, limit: 200, where: { and: [{ email: { in: emails } }, { role: { in: ['admin', 'editor'] } }] } })
  return new Set((docs as { email: string }[]).map((u) => u.email.toLowerCase()))
}

/** Sends (or finishes sending) one intention to each eachNew recipient, individually, no Reply-To. Per-recipient send errors are recorded, but lookups and saves can throw; callers must catch. */
export async function sendIntentionEmail(payload: Payload, id: number, env: Env = process.env): Promise<EmailStatus> {
  const i = (await payload.findByID({ collection: 'intentions', id, ...base })) as unknown as Intention
  if (i.emailStatus && i.emailStatus !== 'pending') return i.emailStatus
  const save = (data: Record<string, unknown>) => payload.update({ collection: 'intentions', id, data, ...base }).then(() => data.emailStatus as EmailStatus)
  const all = recipientsFor(await settingsOf(payload), 'eachNew')
  if (!all.length) return save({ emailStatus: 'skipped', emailError: null })
  const done = new Set((i.emailSentTo ?? []).map((e) => e.toLowerCase()))
  const todo = all.filter((r) => !done.has(r.email))
  if (!smtpConfigured(env)) {
    payload.logger.info({ id, to: todo.map((r) => r.email) }, 'prayer email (SMTP not set up)')
    return save({ emailStatus: 'notConfigured', emailError: null })
  }
  const staff = await staffEmails(payload, todo.map((r) => r.email))
  const site = (env.SITE_URL ?? '').replace(/\/$/, '')
  const errors: string[] = []
  for (const r of todo) {
    const mail = composeIntentionEmail({ intention: i, approveUrl: staff.has(r.email) && site ? `${site}/admin/prayer?id=${i.id}` : null })
    try { await payload.sendEmail({ to: r.email, subject: mail.subject, html: mail.html, text: mail.text }); done.add(r.email) }
    catch (e) { errors.push(`${r.email}: ${errText(e)}`); payload.logger.error({ id, to: r.email, err: errText(e) }, 'prayer email failed') }
  }
  const attempts = (i.emailAttempts ?? 0) + 1
  const status: EmailStatus = errors.length === 0 ? 'sent' : attempts >= 2 ? 'failed' : 'pending'
  return save({ emailStatus: status, emailError: errors.length ? errors.join('; ').slice(0, 500) : null, emailAttempts: attempts, emailSentTo: [...done] })
}

export async function retryIntentionEmails(payload: Payload, now = Date.now(), env: Env = process.env): Promise<{ retried: number }> {
  const { docs } = await payload.find({ collection: 'intentions', ...base, limit: 50,
    where: { and: [{ emailStatus: { equals: 'pending' } }, { emailAttempts: { less_than: 2 } }, { updatedAt: { less_than: new Date(now - RETRY_AFTER_MS).toISOString() } }] } })
  for (const d of docs) {
    try { await sendIntentionEmail(payload, d.id as number, env) } catch (e) { payload.logger.error({ id: d.id, err: errText(e) }, 'prayer email retry crashed') }
  }
  return { retried: docs.length }
}

/** The list (body + .xlsx) to each address individually. Respects pauseAll. */
export async function sendDigest(payload: Payload, i: { rows: Intention[]; title: string; to: string[] }, env: Env = process.env): Promise<{ sent: number; failed: string[] } | 'paused' | 'notConfigured'> {
  if ((await settingsOf(payload)).pauseAll) return 'paused'
  if (!smtpConfigured(env)) { payload.logger.info({ to: i.to, count: i.rows.length }, 'prayer list (SMTP not set up)'); return 'notConfigured' }
  const mail = composeDigest({ rows: i.rows, title: i.title })
  const content = await intentionsToXlsx(i.rows, { forEmail: true })
  const filename = `prayer-intentions-${i.title.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase()}.xlsx`
  let sent = 0
  const failed: string[] = []
  for (const to of i.to) {
    try { await payload.sendEmail({ to, subject: mail.subject, html: mail.html, text: mail.text, attachments: [{ filename, content }] }); sent++ }
    catch (e) { failed.push(to); payload.logger.error({ to, err: errText(e) }, 'prayer list email failed') }
  }
  return { sent, failed }
}

const chicagoStamp = (now: number) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(now)).replace(/[\u202f\u00a0]/g, ' ')

/**
 * Cron: the daily list. Claims the window (writes dailyLastSentAt) before sending so overlapping runs can't double-send.
 * The claim is NOT atomic (read-then-write); it relies on the lab cron running serially (launchd, one process, every 30 min).
 * If nothing actually goes out (not configured, paused, every send failed, or an error after the claim) the claim is rolled back
 * so the next run retries the same window. Never throws after the claim.
 */
export async function runDailyList(payload: Payload, now = Date.now(), env: Env = process.env): Promise<{ sent: number; count: number } | null> {
  const s = await settingsOf(payload)
  const w = dailyWindow(s, now)
  if (!w) return null
  const previous = s.dailyLastSentAt ?? null
  const stamp = chicagoStamp(now)
  const setResult = (data: Record<string, unknown>) => payload.updateGlobal({ slug: 'prayerSettings', ...base, data })
  await setResult({ dailyLastSentAt: new Date(w.to).toISOString() })
  let count = 0
  try {
    const { docs } = await payload.find({ collection: 'intentions', ...base, limit: 1000, sort: 'createdAt',
      where: { and: [{ createdAt: { greater_than_equal: new Date(w.from).toISOString() } }, { createdAt: { less_than: new Date(w.to).toISOString() } }] } })
    const rows = docs as unknown as Intention[]
    count = rows.length
    const to = recipientsFor(s, 'daily').map((r) => r.email)
    if (!rows.length || !to.length) {
      await setResult({ dailyLastResult: `${stamp} · ${count} intention(s) · nothing sent` })
      return { sent: 0, count }
    }
    const r = await sendDigest(payload, { rows, title: digestTitle(w.to), to }, env)
    if (typeof r === 'string' || r.sent === 0) {
      const why = typeof r === 'string' ? r : `all sends failed (${r.failed.join(', ')})`
      await setResult({ dailyLastSentAt: previous, dailyLastResult: `${stamp} · ${count} intention(s) · NOT sent, will retry: ${why}` })
      return { sent: 0, count }
    }
    await setResult({ dailyLastResult: `${stamp} · ${count} intention(s) · ${r.failed.length ? `sent ${r.sent}, FAILED ${r.failed.join(', ')}` : `sent to ${r.sent}`}` })
    return { sent: r.sent, count }
  } catch (e) {
    payload.logger.error({ err: errText(e) }, 'prayer daily list failed')
    try { await setResult({ dailyLastSentAt: previous, dailyLastResult: `${stamp} · NOT sent, will retry: error: ${errText(e)}` }) }
    catch (e2) { payload.logger.error({ err: errText(e2) }, 'prayer daily list rollback failed') }
    return { sent: 0, count }
  }
}

export async function purgeIntentions(payload: Payload, now = Date.now()): Promise<{ deleted: number }> {
  const res = await payload.delete({ collection: 'intentions', ...base, where: { createdAt: { less_than: new Date(now - KEEP_DAYS * 86_400_000).toISOString() } } })
  return { deleted: (res as { docs?: unknown[] }).docs?.length ?? 0 }
}
