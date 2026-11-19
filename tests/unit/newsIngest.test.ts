import { describe, expect, it } from 'vitest'
import { fetchFeed } from '@/lib/news/ingest'

const res = (status: number, body: string, headers: Record<string, string> = {}) => async () => new Response(status === 304 ? null : body, { status, headers })
describe('fetchFeed', () => {
  it('returns the xml and caching headers', async () => {
    const r = await fetchFeed('https://a.org/feed', {}, res(200, '<?xml version="1.0"?><rss/>', { etag: '"1"', 'last-modified': 'Wed, 18 Nov 2026 10:00:00 GMT' }) as never)
    expect(r).toEqual({ status: 'ok', xml: '<?xml version="1.0"?><rss/>', etag: '"1"', lastModified: 'Wed, 18 Nov 2026 10:00:00 GMT' })
  })
  it('304 is unchanged', async () => expect(await fetchFeed('https://a.org/feed', { etag: '"1"' }, res(304, '') as never)).toEqual({ status: 'unchanged' }))
  it('a Cloudflare challenge is reported as blocked', async () => {
    expect(await fetchFeed('https://a.org/feed', {}, res(403, '<title>Just a moment...</title>') as never)).toEqual({ status: 'error', error: 'HTTP 403 (blocked)' })
  })
  it('an HTML page is not a feed', async () => expect(await fetchFeed('https://a.org/feed', {}, res(200, '<!doctype html><html>') as never)).toEqual({ status: 'error', error: 'not a feed' }))
  it('a network failure is an error, not a throw', async () => {
    expect(await fetchFeed('https://a.org/feed', {}, (async () => { throw new Error('ECONNRESET') }) as never)).toEqual({ status: 'error', error: 'ECONNRESET' })
  })
  it('sends our user agent and conditional headers', async () => {
    let seen: Headers | undefined
    await fetchFeed('https://a.org/feed', { etag: '"9"', lastModified: 'x' }, (async (_u: string, init: RequestInit) => { seen = new Headers(init.headers); return new Response(null, { status: 304 }) }) as never)
    expect(seen?.get('user-agent')).toMatch(/^CCM-Lab\/1\.0/)
    expect(seen?.get('if-none-match')).toBe('"9"')
    expect(seen?.get('if-modified-since')).toBe('x')
  })
})
