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
  it('skips art when content-length exceeds 5 MB, without buffering', async () => {
    const big = vi.fn(async (url: string) =>
      url.endsWith('.jpg') ? new Response(img, { status: 200, headers: { 'content-type': 'image/jpeg', 'content-length': String(6 * 1024 * 1024) } }) : new Response(html, { status: 200 }))
    const p = payloadWith({ id: 1, name: 'Called to Communion', producedBy: 'ewtn', ewtnSlug: 'called-to-communion' })
    const r = await fillFromEwtn(p as never, 1, big as never)
    expect(r.filled).not.toContain('artwork')
    expect(p.create).not.toHaveBeenCalled()
  })
  it('skips art on a redirect (manual redirect mode)', async () => {
    const redir = vi.fn(async (url: string, _init?: RequestInit) =>
      url.endsWith('.jpg') ? new Response(null, { status: 302, headers: { location: 'https://evil.example/x.jpg' } }) : new Response(html, { status: 200 }))
    const p = payloadWith({ id: 1, name: 'X', producedBy: 'ewtn', ewtnSlug: 'called-to-communion' })
    const r = await fillFromEwtn(p as never, 1, redir as never)
    expect(r.filled).not.toContain('artwork')
    expect(redir.mock.calls.find((c) => String(c[0]).endsWith('.jpg'))![1]).toMatchObject({ redirect: 'manual' })
  })
  it('throws a not-found error for a missing show', async () => {
    const p = payloadWith(null)
    p.findByID = vi.fn(async () => { throw Object.assign(new Error('Not Found'), { status: 404 }) })
    await expect(fillFromEwtn(p as never, 5, fetchImpl as never)).rejects.toThrow(/not found/i)
  })
  it('fills empty fields, uploads art, never overwrites staff text', async () => {
    const p = payloadWith({ id: 1, name: 'Called to Communion', producedBy: 'ewtn', ewtnSlug: 'called-to-communion', description: 'Our own words' })
    const r = await fillFromEwtn(p as never, 1, fetchImpl as never)
    expect(r.filled).toEqual(['call-in', 'artwork', 'episodes'])
    const data = p.update.mock.calls[0][0].data
    expect(data).toMatchObject({ callIn: '833-288-EWTN (3986)', artwork: 99 })
    expect(data.description).toBeUndefined()
    expect(p.create.mock.calls[0][0]).toMatchObject({ collection: 'media', data: { alt: 'Called to Communion show art' } })
  })
  it('allows an explicit EWTN network', async () => {
    const r = await fillFromEwtn(payloadWith({ id: 1, name: 'X', producedBy: 'ewtn', ewtnSlug: 'called-to-communion' }) as never, 1, fetchImpl as never)
    expect(r.filled.length).toBeGreaterThan(0)
  })
  it('refuses a non-EWTN show', async () => {
    await expect(fillFromEwtn(payloadWith({ id: 1, name: 'K', producedBy: 'other', network: { name: 'Ave Maria Radio', slug: 'ave-maria-radio' }, ewtnSlug: 'x' }) as never, 1, fetchImpl as never)).rejects.toThrow(/only for EWTN programs/)
  })
  it('refuses a show without an EWTN slug', async () => {
    await expect(fillFromEwtn(payloadWith({ id: 1, name: 'X', producedBy: 'ewtn' }) as never, 1, fetchImpl as never)).rejects.toThrow(/EWTN slug/)
  })
})
