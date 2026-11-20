import { describe, expect, it } from 'vitest'
import { createLitRangeHandler } from '@/endpoints/liturgy'

const req = (q: string) => ({ url: `http://x/api/liturgy/range?${q}` }) as never
describe('GET /api/liturgy/range', () => {
  it('400 on a bad range', async () => {
    const h = createLitRangeHandler(async () => [])
    expect((await h(req('start=2026-01-01&end=2026-09-01'))).status).toBe(400)
  })
  it('returns days with a public cache header', async () => {
    const h = createLitRangeHandler(async (s, e) => [{ date: s, end: e }] as never)
    const r = await h(req('start=2026-11-01&end=2026-11-02'))
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toMatch(/public/)
    expect(await r.json()).toEqual({ days: [{ date: '2026-11-01', end: '2026-11-02' }] })
  })
})
