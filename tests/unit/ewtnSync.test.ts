import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { ensureShowStubs, refreshEwtnRecent } from '@/lib/shows/ewtnSync'

const dirHtml = readFileSync('tests/fixtures/ewtn-shows-directory.html', 'utf8')
const showHtml = readFileSync('tests/fixtures/ewtn-show-called-to-communion.html', 'utf8')
const ok = (body: string) => Promise.resolve(new Response(body, { status: 200 }))
const fakePayload = (shows: any[]) => ({
  find: vi.fn(async () => ({ docs: shows })),
  create: vi.fn(async ({ data }: any) => data),
  update: vi.fn(async ({ data }: any) => data),
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
})
const entry = { start: '2026-11-09T19:00:00Z', end: '2026-11-09T20:00:00Z', title: 'Called to Communion', host: 'Dr. David Anders' }

describe('ensureShowStubs', () => {
  it('fetches the directory only when stubs are needed, and creates hidden national shows', async () => {
    const p = fakePayload([])
    const f = vi.fn(() => ok(dirHtml))
    expect(await ensureShowStubs(p as never, [entry], f as never)).toBe(1)
    expect(f).toHaveBeenCalledTimes(1)
    expect(p.create.mock.calls[0][0].data).toMatchObject({ name: 'Called to Communion', visible: false, producedBy: 'ewtn', ewtnSlug: 'called-to-communion' })
    const p2 = fakePayload([{ slug: 'c', name: 'Called to Communion', aliases: [], visible: false }])
    const f2 = vi.fn()
    expect(await ensureShowStubs(p2 as never, [entry], f2 as never)).toBe(0)
    expect(f2).not.toHaveBeenCalled()
  })
  it('one failing create does not block later stubs; only successes are counted', async () => {
    const p = fakePayload([])
    p.create.mockRejectedValueOnce(new Error('bad title'))
    const e2 = { ...entry, title: 'Another Show' }
    const n = await ensureShowStubs(p as never, [entry, e2], (() => ok(dirHtml)) as never)
    expect(p.create).toHaveBeenCalledTimes(2)
    expect(n).toBe(1)
    expect(p.logger.warn).toHaveBeenCalled()
  })
  it('still creates stubs (without ewtnSlug) when the directory fetch fails', async () => {
    const p = fakePayload([])
    await ensureShowStubs(p as never, [entry], (() => Promise.reject(new Error('down'))) as never)
    expect(p.create.mock.calls[0][0].data.ewtnSlug).toBeUndefined()
  })
})

describe('refreshEwtnRecent', () => {
  it('refreshes stale visible EWTN shows only, sequentially', async () => {
    const now = Date.parse('2026-11-11T09:00:00Z')
    const p = fakePayload([
      { id: 1, ewtnSlug: 'called-to-communion', producedBy: 'ewtn', visible: true },
      { id: 3, ewtnSlug: 'x', producedBy: 'other', network: { name: 'Ave Maria Radio', slug: 'ave-maria-radio' }, visible: true },
      { id: 4, ewtnSlug: 'y', producedBy: 'ewtn', visible: true, ewtnFetchedAt: '2026-11-01T00:00:00Z' },
      { id: 2, ewtnSlug: 'son-rise-morning-show', producedBy: 'ewtn', visible: true, ewtnFetchedAt: '2026-11-11T01:00:00Z' },
    ])
    const f = vi.fn(() => ok(showHtml))
    expect(await refreshEwtnRecent(p as never, { fetchImpl: f as never, now })).toBe(2)
    expect(f).toHaveBeenCalledWith('https://www.ewtn.com/radio/shows/called-to-communion', expect.anything())
    expect(p.update.mock.calls[0][0]).toMatchObject({ collection: 'shows', id: 1, data: { ewtnRecent: expect.any(Array), ewtnFetchedAt: '2026-11-11T09:00:00.000Z' } })
  })
})
