import { describe, expect, it, vi } from 'vitest'
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: vi.fn() }))
import { createPrayerSubmitHandler } from '@/endpoints/prayer'
import { recentNames } from '@/lib/prayer/queries'

const NOW = 1_800_000_000_000
function setup(o: { limited?: boolean } = {}) {
  const create = vi.fn(async () => ({ id: 77 }))
  const send = vi.fn(async () => 'sent')
  const handler = createPrayerSubmitHandler({ now: () => NOW, rateLimit: () => !o.limited, send })
  const req = (body: unknown) => ({ payload: { create, logger: { error: vi.fn() } }, headers: new Headers({ 'x-forwarded-for': '1.2.3.4' }), json: async () => body }) as never
  return { handler, req, create, send }
}
const body = (o: Record<string, unknown> = {}) => ({ data: { firstName: 'Sarah', lastName: 'Robichaux', display: 'firstLast', intention: 'For my mother' }, hp: '', t: NOW - 10_000, ...o })

describe('POST /api/prayer/submit', () => {
  it('stores as new + pending, sends, answers ok', async () => {
    const t = setup()
    const r = await t.handler(t.req(body()))
    expect(await r.json()).toEqual({ ok: true })
    expect(t.create).toHaveBeenCalledWith(expect.objectContaining({ collection: 'intentions', overrideAccess: true,
      data: { firstName: 'Sarah', lastName: 'Robichaux', display: 'firstLast', intention: 'For my mother', status: 'new', emailStatus: 'pending', emailAttempts: 0, emailSentTo: [] } }))
    expect(t.send).toHaveBeenCalledWith(expect.anything(), 77)
  })
  it('link → 400 with the field error, nothing stored', async () => {
    const t = setup()
    const r = await t.handler(t.req(body({ data: { firstName: 'A', intention: 'see spam.xyz' } })))
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ errors: { intention: 'Please remove web addresses from your request.' } })
    expect(t.create).not.toHaveBeenCalled()
  })
  it('honeypot / too fast → silent ok, nothing stored', async () => {
    for (const b of [body({ hp: 'x' }), body({ t: NOW - 500 })]) {
      const t = setup()
      expect(await (await t.handler(t.req(b))).json()).toEqual({ ok: true })
      expect(t.create).not.toHaveBeenCalled()
    }
  })
  it('rate limited → 429', async () => {
    const t = setup({ limited: true })
    expect((await t.handler(t.req(body()))).status).toBe(429)
  })
  it('send crash still answers ok', async () => {
    const t = setup()
    t.send.mockRejectedValueOnce(new Error('x'))
    expect((await t.handler(t.req(body()))).status).toBe(200)
  })
})

describe('recentNames', () => {
  const row = (o: Record<string, unknown>) => ({ id: 1, firstName: 'Sarah', lastName: 'Robichaux', display: 'firstLast', intention: 'secret', status: 'approved', createdAt: new Date(NOW - 3_600_000).toISOString(), ...o }) as never
  it('approved, last 7 days, newest 8, display name + time only', () => {
    const rows = [row({}), row({ status: 'new' }), row({ status: 'hidden' }), row({ createdAt: new Date(NOW - 8 * 86_400_000).toISOString() }),
      ...Array.from({ length: 9 }, (_, k) => row({ firstName: `P${k}`, createdAt: new Date(NOW - k * 60_000).toISOString() }))]
    const out = recentNames(rows, NOW)
    expect(out).toHaveLength(8)
    expect(out[0]).toEqual({ name: 'P0 R.', at: new Date(NOW).toISOString() })
    expect(JSON.stringify(out)).not.toMatch(/secret|Robichaux/)
  })
})
