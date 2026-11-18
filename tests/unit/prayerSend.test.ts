import { describe, expect, it, vi } from 'vitest'
import { purgeIntentions, retryIntentionEmails, runDailyList, sendIntentionEmail } from '@/lib/prayer/send'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'

const SMTP = { SMTP_USER: 'website@x.org', SMTP_PASS: 'p', SITE_URL: 'http://lab' }
const INT = { id: 5, firstName: 'Sarah', lastName: 'R', display: 'firstLast', intention: 'x', status: 'new', emailStatus: 'pending', emailAttempts: 0, emailSentTo: [], createdAt: '2026-11-18T10:00:00Z' }
function fake(o: { settings?: Record<string, unknown>; intention?: Record<string, unknown>; failFor?: string[]; staff?: string[]; rows?: unknown[] } = {}) {
  const settings = { pauseAll: false, dailyOn: true, dailyTime: '05:00', recipients: [
    { name: 'Staff', email: 'staff@x.org', eachNew: true, daily: true }, { name: 'Vol', email: 'vol@gmail.com', eachNew: true, daily: true },
  ], ...o.settings }
  const updates: { collection?: string; slug?: string; data: Record<string, unknown> }[] = []
  const raw = {
    findByID: vi.fn(async () => ({ ...INT, ...o.intention })),
    findGlobal: vi.fn(async () => settings),
    updateGlobal: vi.fn(async (a: { slug: string; data: Record<string, unknown> }) => { updates.push(a); return {} }),
    update: vi.fn(async (a: { collection: string; data: Record<string, unknown> }) => { updates.push(a); return {} }),
    find: vi.fn(async (a: { collection: string }) => (a.collection === 'users' ? { docs: (o.staff ?? ['staff@x.org']).map((email) => ({ email, role: 'editor' })) } : { docs: o.rows ?? [{ ...INT, ...o.intention }] })),
    delete: vi.fn(async () => ({ docs: [{ id: 1 }, { id: 2 }] })),
    sendEmail: vi.fn(async (m: { to: string }) => { if (o.failFor?.includes(m.to)) throw new Error('535') }),
    logger: { info: vi.fn(), error: vi.fn() },
  }
  return { payload: raw as never, raw, updates }
}
const sent = (raw: ReturnType<typeof fake>['raw']) => raw.sendEmail.mock.calls.map((c) => c[0] as { to: string; replyTo?: string; html: string; attachments?: unknown[] })

describe('sendIntentionEmail', () => {
  it('one message per recipient, no Reply-To, Approve only for staff', async () => {
    const t = fake()
    expect(await sendIntentionEmail(t.payload, 5, SMTP)).toBe('sent')
    const m = sent(t.raw)
    expect(m.map((x) => x.to)).toEqual(['staff@x.org', 'vol@gmail.com'])
    expect(m.every((x) => x.replyTo === undefined)).toBe(true)
    expect(m[0].html).toContain('/admin/prayer?id=5')
    expect(m[1].html).not.toContain('/admin/prayer')
    expect(t.updates.at(-1)!.data).toMatchObject({ emailStatus: 'sent', emailSentTo: ['staff@x.org', 'vol@gmail.com'], emailAttempts: 1 })
  })
  it('partial failure stays pending; retry only sends to the rest', async () => {
    const t = fake({ failFor: ['vol@gmail.com'] })
    expect(await sendIntentionEmail(t.payload, 5, SMTP)).toBe('pending')
    expect(t.updates.at(-1)!.data).toMatchObject({ emailSentTo: ['staff@x.org'], emailError: expect.stringContaining('535') })
    const t2 = fake({ intention: { emailSentTo: ['staff@x.org'], emailAttempts: 1 } })
    expect(await sendIntentionEmail(t2.payload, 5, SMTP)).toBe('sent')
    expect(sent(t2.raw).map((x) => x.to)).toEqual(['vol@gmail.com'])
  })
  it('second failure → failed', async () => {
    const t = fake({ failFor: ['vol@gmail.com'], intention: { emailSentTo: ['staff@x.org'], emailAttempts: 1 } })
    expect(await sendIntentionEmail(t.payload, 5, SMTP)).toBe('failed')
  })
  it('pause all or no recipients → skipped; no SMTP → notConfigured', async () => {
    expect(await sendIntentionEmail(fake({ settings: { pauseAll: true } }).payload, 5, SMTP)).toBe('skipped')
    expect(await sendIntentionEmail(fake({ settings: { recipients: [] } }).payload, 5, SMTP)).toBe('skipped')
    const t = fake()
    expect(await sendIntentionEmail(t.payload, 5, {})).toBe('notConfigured')
    expect(t.raw.sendEmail).not.toHaveBeenCalled()
  })
  it('already done → no-op', async () => {
    const t = fake({ intention: { emailStatus: 'sent' } })
    expect(await sendIntentionEmail(t.payload, 5, SMTP)).toBe('sent')
    expect(t.raw.sendEmail).not.toHaveBeenCalled()
  })
})

describe('retryIntentionEmails', () => {
  it('retries pending ones older than a minute', async () => {
    const t = fake()
    expect(await retryIntentionEmails(t.payload, Date.parse('2026-11-18T10:05:00Z'), SMTP)).toEqual({ retried: 1 })
  })
})

describe('runDailyList', () => {
  const at = (h: number) => chicagoWallToUtc('2026-11-18', h * 60)
  it('claims the window first, then sends individually with the xlsx attached', async () => {
    const t = fake()
    expect(await runDailyList(t.payload, at(5) + 60_000, SMTP)).toEqual({ sent: 2, count: 1 })
    expect(t.raw.updateGlobal.mock.invocationCallOrder[0]).toBeLessThan(t.raw.sendEmail.mock.invocationCallOrder[0])
    expect(t.updates[0].data).toMatchObject({ dailyLastSentAt: new Date(at(5)).toISOString() })
    const m = sent(t.raw)
    expect(m.map((x) => x.to)).toEqual(['staff@x.org', 'vol@gmail.com'])
    expect(m[0].attachments).toHaveLength(1)
    expect(m[0].replyTo).toBeUndefined()
  })
  it('empty window advances the clock and sends nothing', async () => {
    const t = fake({ rows: [] })
    expect(await runDailyList(t.payload, at(6), SMTP)).toEqual({ sent: 0, count: 0 })
    expect(t.raw.sendEmail).not.toHaveBeenCalled()
    expect(t.updates.some((u) => u.data.dailyLastSentAt)).toBe(true)
  })
  const lastSent = (t: ReturnType<typeof fake>) => t.updates.filter((u) => 'dailyLastSentAt' in u.data).at(-1)!.data.dailyLastSentAt
  const lastResult = (t: ReturnType<typeof fake>) => t.updates.filter((u) => 'dailyLastResult' in u.data).at(-1)!.data.dailyLastResult as string
  it('notConfigured → claim rolled back', async () => {
    const t = fake({ settings: { dailyLastSentAt: '2026-11-17T11:00:00.000Z' } })
    expect(await runDailyList(t.payload, at(5) + 60_000, {})).toEqual({ sent: 0, count: 1 })
    expect(lastSent(t)).toBe('2026-11-17T11:00:00.000Z')
    expect(lastResult(t)).toContain('NOT sent')
  })
  it('all recipients fail → claim rolled back to null', async () => {
    const t = fake({ failFor: ['staff@x.org', 'vol@gmail.com'] })
    expect(await runDailyList(t.payload, at(5) + 60_000, SMTP)).toEqual({ sent: 0, count: 1 })
    expect(lastSent(t)).toBeNull()
  })
  it('partial success keeps the claim and records failures', async () => {
    const t = fake({ failFor: ['vol@gmail.com'] })
    expect(await runDailyList(t.payload, at(5) + 60_000, SMTP)).toEqual({ sent: 1, count: 1 })
    expect(lastSent(t)).toBe(new Date(at(5)).toISOString())
    expect(lastResult(t)).toContain('FAILED vol@gmail.com')
  })
  it('throw after the claim → rolled back and error recorded', async () => {
    const t = fake()
    t.raw.find.mockRejectedValueOnce(new Error('db down'))
    expect(await runDailyList(t.payload, at(5) + 60_000, SMTP)).toEqual({ sent: 0, count: 0 })
    expect(lastSent(t)).toBeNull()
    expect(lastResult(t)).toContain('db down')
  })
  it('not due → null', async () => {
    expect(await runDailyList(fake().payload, at(4), SMTP)).toBeNull()
  })
})

describe('purgeIntentions', () => {
  it('deletes older than 90 days', async () => {
    const t = fake()
    const now = Date.parse('2026-11-18T00:00:00Z')
    expect(await purgeIntentions(t.payload, now)).toEqual({ deleted: 2 })
    expect(t.raw.delete).toHaveBeenCalledWith(expect.objectContaining({ collection: 'intentions', overrideAccess: true,
      where: { createdAt: { less_than: new Date(now - 90 * 86_400_000).toISOString() } } }))
  })
})
