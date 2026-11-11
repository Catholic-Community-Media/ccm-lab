import { beforeEach, describe, expect, it, vi } from 'vitest'

const fill = vi.hoisted(() => vi.fn())
vi.mock('@/lib/shows/ewtnSync', () => {
  class ShowNotFoundError extends Error {}
  return { fillFromEwtn: fill, ShowNotFoundError }
})
import { ShowNotFoundError } from '@/lib/shows/ewtnSync'
import { ewtnFillEndpoint } from '@/endpoints/ewtnFill'

const call = (user: unknown, id: string | undefined = '7') =>
  ewtnFillEndpoint.handler({ user, routeParams: { id }, payload: {} } as never) as Promise<Response>

beforeEach(() => { fill.mockReset() })

describe('ewtn-fill endpoint', () => {
  it('401 without a user', async () => {
    expect((await call(null)).status).toBe(401)
    expect(fill).not.toHaveBeenCalled()
  })
  it('403 for non admin/editor', async () => {
    expect((await call({ role: 'volunteer' })).status).toBe(403)
    expect(fill).not.toHaveBeenCalled()
  })
  it('400 when the show has no slug', async () => {
    fill.mockImplementation(async () => { throw new Error('Add the EWTN slug first') })
    expect((await call({ role: 'editor' })).status).toBe(400)
  })
  it('404 when the show does not exist', async () => {
    fill.mockImplementation(async () => { throw new ShowNotFoundError('Show not found') })
    expect((await call({ role: 'admin' }, '999')).status).toBe(404)
  })
  it('502 on other failures', async () => {
    fill.mockImplementation(async () => { throw new Error('HTTP 500') })
    expect((await call({ role: 'admin' })).status).toBe(502)
  })
  it('ok with filled list', async () => {
    fill.mockResolvedValue({ filled: ['call-in', 'episodes'] })
    const r = await call({ role: 'admin' })
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ ok: true, filled: ['call-in', 'episodes'] })
    expect(fill).toHaveBeenCalledWith({}, '7')
  })
})
