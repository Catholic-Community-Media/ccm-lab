import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { createNewsImageHandler } from '@/endpoints/newsImage'
import { imageVersion } from '@/lib/photos/version'

const media = { id: 3, filename: 'a.jpg', width: 4000, height: 3000, focalX: 50, focalY: 50, updatedAt: '2026-11-20T10:00:00.000Z' }
const story = (o: Record<string, unknown> = {}) => ({ id: 7, slug: 'big-news', type: 'news', status: 'published', publishAt: null, updatedAt: '2026-11-23T19:00:00.000Z', image: media, photoShapes: undefined, inline: {}, ...o })
const V = imageVersion('2026-11-23T19:00:00.000Z', media.updatedAt)
function setup(s: unknown, o: Partial<Record<string, unknown>> = {}) {
  const render = vi.fn(async (_i: Record<string, unknown>) => Buffer.from('jpeg'))
  const navy = vi.fn(async () => Buffer.from('navy'))
  const log = vi.fn()
  const h = createNewsImageHandler({ now: () => Date.parse('2026-11-23T20:00:00Z'), loadStory: async () => s as never, loadMedia: async () => null,
    loadSettings: async () => ({ tags: [], credits: [], logo: 'mark', fallbackPhotoId: null }), read: async () => Buffer.from('orig'), render, navy, log, ...o } as never)
  const req = (shape: string, q = `v=${V}`, user: unknown = null) => ({ routeParams: { id: '7', shape }, searchParams: new URLSearchParams(q), user, payload: {} }) as never
  return { h, req, render, navy, log }
}

describe('GET /news-image/:id/:shape', () => {
  it('current version: long cache; wrong version: short cache', async () => {
    const { h, req } = setup(story())
    const ok = await h(req('wide'))
    expect(ok.headers.get('content-type')).toBe('image/jpeg')
    expect(ok.headers.get('cache-control')).toBe('public, max-age=86400, s-maxage=604800, immutable')
    expect((await h(req('wide', 'v=1-1'))).headers.get('cache-control')).toBe('public, max-age=300')
  })
  it('graphics only with g=1; download names the file', async () => {
    const { h, req, render } = setup(story())
    await h(req('social', `v=${V}`))
    expect(render.mock.calls[0][0]).not.toHaveProperty('graphics')
    const r = await h(req('social', `v=${V}&g=1&download=1`))
    expect(render.mock.calls[1][0]).toHaveProperty('graphics')
    expect(r.headers.get('content-disposition')).toBe('attachment; filename="big-news-social.jpg"')
  })
  it('drafts: 404 signed out, private for staff', async () => {
    const { h, req } = setup(story({ status: 'draft' }))
    expect((await h(req('wide'))).status).toBe(404)
    expect((await h(req('wide', `v=${V}`, { role: 'contributor' }))).headers.get('cache-control')).toBe('private, no-store')
    const future = setup(story({ publishAt: '2026-12-01T00:00:00Z' }))
    expect((await future.h(future.req('wide'))).status).toBe(404)
  })
  it('unknown shape / story → 404', async () => {
    const { h, req } = setup(story())
    expect((await h(req('banner'))).status).toBe(404)
    expect((await setup(null).h(req('wide'))).status).toBe(404)
  })
  it('no photo or shape off → fallback (navy when none set), short cache, logged', async () => {
    const a = setup(story({ image: null }))
    const r = await a.h(a.req('wide'))
    expect(a.navy).toHaveBeenCalled(); expect(r.headers.get('cache-control')).toBe('public, max-age=300')
    expect(a.log).toHaveBeenCalledWith(expect.stringContaining('reason=no-photo'))
    const b = setup(story())
    await b.h(b.req('square')) // square is off by default
    expect(b.log).toHaveBeenCalledWith(expect.stringContaining('reason=shape-off'))
  })
  it('unreadable photo → fallback, logged', async () => {
    const { h, req, log } = setup(story(), { read: async () => { throw new Error('NoSuchKey') } })
    expect((await h(req('wide'))).status).toBe(200)
    expect(log).toHaveBeenCalledWith(expect.stringContaining('reason=read-failed'))
  })
  it('reflection without photo → 404 (keeps its tile)', async () => {
    const { h, req } = setup(story({ type: 'reflection', image: null }))
    expect((await h(req('wide'))).status).toBe(404)
  })
  it('inline-<blockId> uses that block’s photo and crop, never graphics', async () => {
    const { h, req, render } = setup(story({ inline: { abc: { photo: media, shape: 'square', crop: { x: 0, y: 0, w: 0.75, h: 1 } } } }))
    await h(req('inline-abc', `v=${V}&g=1`))
    expect(render.mock.calls[0][0]).toMatchObject({ out: { w: 1080, h: 1080 } })
    expect(render.mock.calls[0][0]).not.toHaveProperty('graphics')
  })
})
