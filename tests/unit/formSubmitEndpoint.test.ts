import { describe, expect, it, vi } from 'vitest'
import { createFormSubmitHandler } from '@/endpoints/formSubmit'

const NOW = 1_800_000_000_000
const FORM = { id: 7, title: 'General inquiry', recipients: [{ email: 'a@x.org' }], fields: [
  { blockType: 'text', name: 'name', label: 'Name', required: true }, { blockType: 'email', name: 'email', label: 'Email', required: true },
] }
function setup(opts: { form?: unknown; limited?: boolean } = {}) {
  const create = vi.fn(async () => ({ id: 55 }))
  const send = vi.fn(async () => 'sent' as const)
  const handler = createFormSubmitHandler({ now: () => NOW, rateLimit: () => !opts.limited, sendSubmissionEmail: send })
  const payload = { findByID: vi.fn(async () => { if (opts.form === null) throw new Error('nf'); return opts.form ?? FORM }), create }
  const req = (body: unknown) => ({ payload, headers: new Headers({ 'x-forwarded-for': '1.2.3.4' }), json: async () => body }) as never
  return { handler, req, create, send }
}
const body = (over: Record<string, unknown> = {}) => ({ formId: 7, data: { name: 'Jane', email: 'jane@example.com' }, hp: '', t: NOW - 10_000, ...over })

describe('POST /api/form-submit', () => {
  it('stores the rows, sends the email, answers ok', async () => {
    const t = setup()
    const r = await t.handler(t.req(body()))
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ ok: true })
    expect(t.create).toHaveBeenCalledWith(expect.objectContaining({ collection: 'form-submissions', overrideAccess: true,
      data: { form: 7, submissionData: [{ field: 'name', value: 'Jane' }, { field: 'email', value: 'jane@example.com' }], emailStatus: 'pending', emailAttempts: 0 } }))
    expect(t.send).toHaveBeenCalledWith(expect.anything(), 55)
  })
  it('answers ok even when the email fails', async () => {
    const t = setup()
    t.send.mockRejectedValueOnce(new Error('boom'))
    expect((await t.handler(t.req(body()))).status).toBe(200)
  })
  it('400 with per-field errors', async () => {
    const t = setup()
    const r = await t.handler(t.req(body({ data: { name: '', email: 'x' } })))
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ errors: { name: 'Please fill this in.', email: 'Please enter a valid email address.' } })
    expect(t.create).not.toHaveBeenCalled()
  })
  it('honeypot filled with invalid data still gets 200 ok, nothing stored or sent', async () => {
    const t = setup()
    const r = await t.handler(t.req(body({ hp: 'http://spam', data: { name: '', email: 'x' } })))
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ ok: true })
    expect(t.create).not.toHaveBeenCalled()
    expect(t.send).not.toHaveBeenCalled()
  })
  it('too-fast fill with invalid data also gets 200 ok', async () => {
    const t = setup()
    const r = await t.handler(t.req(body({ t: NOW - 500, data: {} })))
    expect(r.status).toBe(200)
    expect(t.create).not.toHaveBeenCalled()
  })
  it('spam gets the normal success and nothing is stored or sent', async () => {
    for (const b of [body({ hp: 'x' }), body({ t: NOW - 500 }), body({ data: { name: 'http://a.co http://b.co http://c.co http://d.co', email: 'j@e.co' } })]) {
      const t = setup()
      const r = await t.handler(t.req(b))
      expect(r.status).toBe(200)
      expect(t.create).not.toHaveBeenCalled()
      expect(t.send).not.toHaveBeenCalled()
    }
  })
  it('429 when rate limited, 404 for an unknown form, 400 for a bad body', async () => {
    let t = setup({ limited: true })
    expect((await t.handler(t.req(body()))).status).toBe(429)
    t = setup({ form: null })
    expect((await t.handler(t.req(body()))).status).toBe(404)
    t = setup()
    expect((await t.handler(t.req({ formId: 'x' }))).status).toBe(400)
  })
})
