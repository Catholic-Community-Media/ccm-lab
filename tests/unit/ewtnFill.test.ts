import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { fillFromEwtn } from '@/lib/shows/ewtnSync'

const html = readFileSync('tests/fixtures/ewtn-show-called-to-communion.html', 'utf8')
const img = new Uint8Array([0xff, 0xd8, 0xff, 0xd9])
const fetchImpl = vi.fn(async (url: string) =>
  url.endsWith('.jpg') ? new Response(img, { status: 200, headers: { 'content-type': 'image/jpeg' } }) : new Response(html, { status: 200 }))
const payloadWith = (doc: any) => ({
  findByID: vi.fn(async () => doc),
  create: vi.fn(async (_a: any) => ({ id: 99 })),
  update: vi.fn(async (_a: any) => _a.data),
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
})

describe('fillFromEwtn', () => {
  it('fills empty fields, uploads art, never overwrites staff text', async () => {
    const p = payloadWith({ id: 1, name: 'Called to Communion', ewtnSlug: 'called-to-communion', description: 'Our own words' })
    const r = await fillFromEwtn(p as never, 1, fetchImpl as never)
    expect(r.filled).toEqual(['call-in', 'artwork', 'episodes'])
    const data = p.update.mock.calls[0][0].data
    expect(data).toMatchObject({ callIn: '833-288-EWTN (3986)', artwork: 99 })
    expect(data.description).toBeUndefined()
    expect(p.create.mock.calls[0][0]).toMatchObject({ collection: 'media', data: { alt: 'Called to Communion show art' } })
  })
  it('refuses a show without an EWTN slug', async () => {
    await expect(fillFromEwtn(payloadWith({ id: 1, name: 'X' }) as never, 1, fetchImpl as never)).rejects.toThrow(/EWTN slug/)
  })
})
