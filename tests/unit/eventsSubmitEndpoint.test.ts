import { describe, expect, it, vi } from 'vitest'
import { createEventSubmitHandler } from '@/endpoints/eventCalendar'

const good = { firstName: 'Ann', lastName: 'Lee', email: 'ann@parish.org', title: 'Mission', location: 'St. Mary', city: 'New Roads', state: 'LA', zip: '',
  phone: '225', sponsor: [], startDate: '2026-12-01', endDate: '2026-12-01', startTime: '', endTime: '', summary: '', description: 'Come', website: '' }
function req(o: { data?: unknown; file?: { data: Buffer; name: string; size: number } } = {}) {
  const created: { collection: string; data: Record<string, unknown> }[] = []
  const r = {
    data: o.data, file: o.file, headers: new Headers({ 'x-forwarded-for': '1.2.3.4' }),
    payload: {
      create: vi.fn(async (a: { collection: string; data: Record<string, unknown> }) => { created.push(a); return { id: created.length } }),
      update: vi.fn(async () => ({})), logger: { error: vi.fn() },
    },
  }
  return { r: r as never, created, raw: r }
}
const deps = (o: Partial<{ rate: boolean; today: string }> = {}) => ({
  now: () => 10_000_000, today: () => o.today ?? '2026-11-18', rateLimit: () => o.rate ?? true, send: vi.fn(async () => 'sent'), parse: async () => {},
})

describe('event submit endpoint', () => {
  it('creates a draft and emails', async () => {
    const d = deps()
    const t = req({ data: { data: good, hp: '', t: 1 } })
    const res = await createEventSubmitHandler(d)(t.r)
    expect(res.status).toBe(200)
    expect(t.created[0]).toMatchObject({ collection: 'events', data: { status: 'draft', source: 'submission', title: 'Mission' } })
    expect(d.send).toHaveBeenCalledWith(expect.anything(), 1)
  })
  it('stores an uploaded file as a staff-only eventFile linked both ways', async () => {
    const pdf = Buffer.from('%PDF-1.4\n%%EOF')
    const t = req({ data: { data: good, hp: '', t: 1 }, file: { data: pdf, name: 'f.pdf', size: pdf.length } })
    await createEventSubmitHandler(deps())(t.r)
    expect(t.created.map((c) => c.collection)).toEqual(['eventFiles', 'events'])
    expect(t.created[1].data.submittedFile).toBe(1)
    expect(t.raw.payload.update).toHaveBeenCalledWith(expect.objectContaining({ collection: 'eventFiles', id: 1, data: { event: 2 } }))
  })
  it('honeypot → silent ok, nothing stored; rate limit → 429; invalid → 400 with errors; bad file → 400 on file', async () => {
    const hp = req({ data: { data: good, hp: 'x', t: 1 } })
    expect((await createEventSubmitHandler(deps())(hp.r)).status).toBe(200)
    expect(hp.created).toEqual([])
    expect((await createEventSubmitHandler(deps({ rate: false }))(req({ data: { data: good, hp: '', t: 1 } }).r)).status).toBe(429)
    const bad = await createEventSubmitHandler(deps())(req({ data: { data: { ...good, email: '' }, hp: '', t: 1 } }).r)
    expect(bad.status).toBe(400)
    expect(await bad.json()).toEqual({ errors: { email: 'Please fill this in.' } })
    const badFile = await createEventSubmitHandler(deps())(req({ data: { data: good, hp: '', t: 1 }, file: { data: Buffer.from('<svg/>'), name: 'a.svg', size: 6 } }).r)
    expect(await badFile.json()).toEqual({ errors: { file: 'Please choose a JPEG, PNG or WebP image, or a PDF.' } })
  })
})
