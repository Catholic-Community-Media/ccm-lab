import type { Payload } from 'payload'
import { composeEmail } from './email'
import type { EmailStatus, FormDef, StoredSubmission } from './types'

const RETRY_AFTER_MS = 60_000

/** Sends (or re-sends) one submission's email and records the outcome (spec §4). Never throws. */
export async function sendSubmissionEmail(payload: Payload, id: number, env: Record<string, string | undefined> = process.env): Promise<EmailStatus> {
  const sub = (await payload.findByID({ collection: 'form-submissions', id, depth: 0, overrideAccess: true })) as unknown as StoredSubmission
  if (sub.emailStatus && sub.emailStatus !== 'pending') return sub.emailStatus
  const formId = typeof sub.form === 'object' ? sub.form.id : sub.form
  const form = (await payload.findByID({ collection: 'forms', id: formId, depth: 0, overrideAccess: true })) as unknown as FormDef
  const mail = composeEmail({ form, rows: sub.submissionData ?? [], id: sub.id, siteUrl: env.SITE_URL })
  const attempts = (sub.emailAttempts ?? 0) + 1
  const save = (data: { emailStatus: EmailStatus; emailError: string | null; emailAttempts: number }) =>
    payload.update({ collection: 'form-submissions', id, data, overrideAccess: true, depth: 0 }).then(() => data.emailStatus)
  if (!mail) return save({ emailStatus: 'skipped', emailError: null, emailAttempts: sub.emailAttempts ?? 0 })
  if (!env.SMTP_PASS) {
    payload.logger.info({ to: mail.to, replyTo: mail.replyTo, subject: mail.subject, text: mail.text }, 'form email (SMTP not set up)')
    return save({ emailStatus: 'notConfigured', emailError: null, emailAttempts: sub.emailAttempts ?? 0 })
  }
  try {
    await payload.sendEmail({ to: mail.to.join(', '), replyTo: mail.replyTo.join(', '), subject: mail.subject, html: mail.html, text: mail.text })
    return save({ emailStatus: 'sent', emailError: null, emailAttempts: attempts })
  } catch (err) {
    const message = String((err as Error)?.message ?? err).slice(0, 500)
    payload.logger.error({ id, attempts, err: message }, 'form email failed')
    return save({ emailStatus: attempts >= 2 ? 'failed' : 'pending', emailError: message, emailAttempts: attempts })
  }
}

/** The one retry (spec §4): pending submissions that failed once, at least a minute ago. Run from the lab cron. */
export async function retryFormEmails(payload: Payload, now = Date.now(), env: Record<string, string | undefined> = process.env): Promise<{ retried: number }> {
  const { docs } = await payload.find({
    collection: 'form-submissions', depth: 0, limit: 50, overrideAccess: true,
    where: { and: [{ emailStatus: { equals: 'pending' } }, { emailAttempts: { equals: 1 } }, { updatedAt: { less_than: new Date(now - RETRY_AFTER_MS).toISOString() } }] },
  })
  for (const d of docs) await sendSubmissionEmail(payload, d.id as number, env)
  return { retried: docs.length }
}
