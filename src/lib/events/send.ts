import type { Payload } from 'payload'
import { smtpConfigured } from '@/lib/forms/plugin'
import type { EmailStatus } from '@/lib/forms/types'
import { composeEventEmail } from './email'
import type { EventDoc } from './types'

const RETRY_AFTER_MS = 60_000

/** Sends (or re-sends once) the submission email and records the outcome. Never throws. */
export async function sendEventEmail(payload: Payload, id: number, env: Record<string, string | undefined> = process.env): Promise<EmailStatus> {
  const ev = (await payload.findByID({ collection: 'events', id, depth: 0, overrideAccess: true })) as unknown as EventDoc
  if (ev.emailStatus && ev.emailStatus !== 'pending') return ev.emailStatus as EmailStatus
  const settings = (await payload.findGlobal({ slug: 'eventSettings', depth: 0, overrideAccess: true })) as { recipients?: { email: string }[] | null }
  const mail = composeEventEmail({ event: ev, recipients: (settings.recipients ?? []).map((r) => r.email), siteUrl: env.SITE_URL })
  const attempts = (ev.emailAttempts ?? 0) + 1
  const save = (data: { emailStatus: EmailStatus; emailError: string | null; emailAttempts: number }) =>
    payload.update({ collection: 'events', id, data, overrideAccess: true, depth: 0, context: { skipRevalidate: true } }).then(() => data.emailStatus)
  if (!mail) return save({ emailStatus: 'skipped', emailError: null, emailAttempts: ev.emailAttempts ?? 0 })
  if (!smtpConfigured(env)) {
    payload.logger.info({ to: mail.to, subject: mail.subject }, 'event email (SMTP not set up)')
    return save({ emailStatus: 'notConfigured', emailError: null, emailAttempts: ev.emailAttempts ?? 0 })
  }
  try {
    await payload.sendEmail({ to: mail.to.join(', '), replyTo: mail.replyTo.join(', '), subject: mail.subject, html: mail.html, text: mail.text })
    return save({ emailStatus: 'sent', emailError: null, emailAttempts: attempts })
  } catch (err) {
    const message = String((err as Error)?.message ?? err).slice(0, 500)
    payload.logger.error({ id, attempts, err: message }, 'event email failed')
    return save({ emailStatus: attempts >= 2 ? 'failed' : 'pending', emailError: message, emailAttempts: attempts })
  }
}

export async function retryEventEmails(payload: Payload, now = Date.now(), env: Record<string, string | undefined> = process.env): Promise<{ retried: number }> {
  const { docs } = await payload.find({ collection: 'events', depth: 0, limit: 50, overrideAccess: true,
    where: { and: [{ emailStatus: { equals: 'pending' } }, { emailAttempts: { less_than: 2 } }, { updatedAt: { less_than: new Date(now - RETRY_AFTER_MS).toISOString() } }] } })
  for (const d of docs) { try { await sendEventEmail(payload, d.id as number, env) } catch (err) { payload.logger.error({ id: d.id, err: String(err) }, 'event email retry crashed') } }
  return { retried: docs.length }
}
