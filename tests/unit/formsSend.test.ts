import { describe, expect, it, vi } from 'vitest'
import { retryFormEmails, sendSubmissionEmail } from '@/lib/forms/send'

const FORM = { id: 7, title: 'General inquiry', recipients: [{ email: 'a@x.org' }], fields: [{ blockType: 'email', name: 'email', label: 'Email' }] }
function fakePayload(opts: { sub?: Record<string, unknown>; form?: Record<string, unknown>; sendFails?: boolean } = {}) {
  const sub = { id: 5, form: 7, submissionData: [{ field: 'email', value: 'j@example.com' }], emailAttempts: 0, emailStatus: 'pending', createdAt: '2026-11-17T10:00:00Z', ...opts.sub }
  const updates: Record<string, unknown>[] = []
  const payload = {
    findByID: vi.fn(async ({ collection }: { collection: string }) => (collection === 'forms' ? { ...FORM, ...opts.form } : sub)),
    update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => { updates.push(data); return {} }),
    find: vi.fn(async (_a: { where: unknown }) => ({ docs: [sub] })),
    sendEmail: vi.fn(async (_m: Record<string, unknown>) => { if (opts.sendFails) throw new Error('535 auth failed') }),
    logger: { info: vi.fn(), error: vi.fn() },
  }
  return { payload: payload as never, raw: payload, updates }
}
const SMTP = { SMTP_USER: 'website@x.org', SMTP_PASS: 'p' }

describe('sendSubmissionEmail', () => {
  it('sends one email to the recipients with Reply-To the same list and marks it sent', async () => {
    const t = fakePayload()
    expect(await sendSubmissionEmail(t.payload, 5, SMTP)).toBe('sent')
    expect(t.raw.sendEmail).toHaveBeenCalledTimes(1)
    const msg = t.raw.sendEmail.mock.calls[0][0] as Record<string, unknown>
    expect(msg.to).toBe('a@x.org')
    expect(msg.replyTo).toBe('a@x.org')
    expect(t.updates.at(-1)).toEqual({ emailStatus: 'sent', emailError: null, emailAttempts: 1 })
  })
  it('first failure stays pending for the retry; second failure is failed with the error', async () => {
    const t = fakePayload({ sendFails: true })
    expect(await sendSubmissionEmail(t.payload, 5, SMTP)).toBe('pending')
    expect(t.updates.at(-1)).toEqual({ emailStatus: 'pending', emailError: '535 auth failed', emailAttempts: 1 })
    const t2 = fakePayload({ sendFails: true, sub: { emailAttempts: 1 } })
    expect(await sendSubmissionEmail(t2.payload, 5, SMTP)).toBe('failed')
    expect(t2.updates.at(-1)).toEqual({ emailStatus: 'failed', emailError: '535 auth failed', emailAttempts: 2 })
  })
  it('no recipients → skipped, nothing sent', async () => {
    const t = fakePayload({ form: { recipients: [] } })
    expect(await sendSubmissionEmail(t.payload, 5, SMTP)).toBe('skipped')
    expect(t.raw.sendEmail).not.toHaveBeenCalled()
  })
  it('no SMTP password → notConfigured, the email is logged (no secrets), nothing sent', async () => {
    const t = fakePayload()
    expect(await sendSubmissionEmail(t.payload, 5, {})).toBe('notConfigured')
    expect(t.raw.sendEmail).not.toHaveBeenCalled()
    expect(t.raw.logger.info).toHaveBeenCalledWith(expect.objectContaining({ to: ['a@x.org'], replyTo: ['a@x.org'] }), expect.stringContaining('form email (SMTP not set up)'))
  })
  it('only SMTP_PASS set (no user) → notConfigured, never marked sent', async () => {
    const t = fakePayload()
    expect(await sendSubmissionEmail(t.payload, 5, { SMTP_PASS: 'p' })).toBe('notConfigured')
    expect(t.raw.sendEmail).not.toHaveBeenCalled()
  })
  it('does nothing for a submission already sent', async () => {
    const t = fakePayload({ sub: { emailStatus: 'sent' } })
    expect(await sendSubmissionEmail(t.payload, 5, SMTP)).toBe('sent')
    expect(t.raw.sendEmail).not.toHaveBeenCalled()
  })
})

describe('retryFormEmails', () => {
  it('retries pending submissions with one attempt that are over a minute old', async () => {
    const t = fakePayload({ sub: { emailAttempts: 1 } })
    const r = await retryFormEmails(t.payload, Date.parse('2026-11-17T10:05:00Z'), SMTP)
    expect(r).toEqual({ retried: 1 })
    const where = (t.raw.find.mock.calls[0][0] as { where: unknown }).where
    expect(where).toEqual({ and: [{ emailStatus: { equals: 'pending' } }, { emailAttempts: { less_than: 2 } }, { updatedAt: { less_than: '2026-11-17T10:04:00.000Z' } }] })
  })
  it('retries a pending row with 0 attempts (never tried)', async () => {
    const t = fakePayload({ sub: { emailAttempts: 0 } })
    expect(await retryFormEmails(t.payload, Date.parse('2026-11-17T10:05:00Z'), SMTP)).toEqual({ retried: 1 })
    expect(t.raw.sendEmail).toHaveBeenCalledTimes(1)
  })
  it('one throwing item does not abort the batch', async () => {
    const t = fakePayload()
    t.raw.find.mockResolvedValueOnce({ docs: [{ id: 5 }, { id: 5 }] } as never)
    t.raw.findByID.mockRejectedValueOnce(new Error('db down'))
    expect(await retryFormEmails(t.payload, Date.now(), SMTP)).toEqual({ retried: 2 })
    expect(t.raw.sendEmail).toHaveBeenCalledTimes(1)
    expect(t.raw.logger.error).toHaveBeenCalled()
  })
})
