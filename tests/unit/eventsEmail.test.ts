import { describe, expect, it, vi } from 'vitest'
import { composeEventEmail } from '@/lib/events/email'
import { sendEventEmail } from '@/lib/events/send'

const ev = { id: 12, title: 'Advent <Mission>\r\nBcc: x', kind: 'community', status: 'draft', start: '2026-12-07T00:30:00.000Z', end: '2026-12-07T02:00:00.000Z', allDay: false,
  location: 'St. Mary', city: 'New Roads', state: 'LA', summary: 'Three nights', description: { root: { children: [] } }, registrationUrl: 'https://stmary.org',
  submitter: { firstName: 'Ann', lastName: 'Lee', email: 'ann@parish.org', phone: '225', sponsor: ['parish'] }, emailStatus: 'pending', emailAttempts: 0 } as never

describe('composeEventEmail', () => {
  it('one email to all recipients, Reply-To = recipients, Reply to <name>, Review the draft', () => {
    const m = composeEventEmail({ event: ev, recipients: ['a@ccm.org', 'b@ccm.org'], siteUrl: 'http://lab/' })!
    expect(m.to).toEqual(['a@ccm.org', 'b@ccm.org'])
    expect(m.replyTo).toEqual(['a@ccm.org', 'b@ccm.org'])
    expect(m.subject).toBe('Event submission #12 — Advent <Mission> Bcc: x')
    expect(m.html).toContain('href="mailto:ann@parish.org')
    expect(m.html).toContain('Reply to Ann Lee')
    expect(m.html).toContain('href="http://lab/admin/collections/events/12"')
    expect(m.html).toContain('Review the draft')
    expect(m.html).toContain('Advent &lt;Mission&gt;')
    expect(m.text).toContain('Church Parish')
  })
  it('no recipients → null', () => expect(composeEventEmail({ event: ev, recipients: [] })).toBeNull())
})

describe('sendEventEmail', () => {
  const fake = (o: { fail?: boolean; recipients?: { email: string }[]; status?: string } = {}) => {
    const raw = {
      findByID: vi.fn(async () => ({ ...(ev as object), emailStatus: o.status ?? 'pending' })),
      findGlobal: vi.fn(async () => ({ recipients: o.recipients ?? [{ email: 'a@ccm.org' }] })),
      update: vi.fn(async () => ({})),
      sendEmail: vi.fn(async () => { if (o.fail) throw new Error('535') }),
      logger: { info: vi.fn(), error: vi.fn() },
    }
    return { raw, payload: raw as never }
  }
  const SMTP = { SMTP_USER: 'u', SMTP_PASS: 'p', SITE_URL: 'http://lab' }
  it('sends once and records it', async () => {
    const t = fake()
    expect(await sendEventEmail(t.payload, 12, SMTP)).toBe('sent')
    expect(t.raw.sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: 'a@ccm.org', replyTo: 'a@ccm.org' }))
    expect(t.raw.update).toHaveBeenCalledWith(expect.objectContaining({ data: { emailStatus: 'sent', emailError: null, emailAttempts: 1 } }))
  })
  it('first failure stays pending; no recipients → skipped; no SMTP → notConfigured; done → no-op', async () => {
    expect(await sendEventEmail(fake({ fail: true }).payload, 12, SMTP)).toBe('pending')
    expect(await sendEventEmail(fake({ recipients: [] }).payload, 12, SMTP)).toBe('skipped')
    expect(await sendEventEmail(fake().payload, 12, {})).toBe('notConfigured')
    const t = fake({ status: 'sent' })
    expect(await sendEventEmail(t.payload, 12, SMTP)).toBe('sent')
    expect(t.raw.sendEmail).not.toHaveBeenCalled()
  })
})
