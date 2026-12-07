import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

// Old eCatholic URLs (src/lib/site/legacyPaths.ts). Data-independent, so safe against the real lab.
test.describe('old eCatholic links', () => {
  for (const [from, to] of [
    ['/about-us', /\/story$/],
    ['/contact-us', /\/contact$/],
    ['/people/johnny-hebert', /\/staff$/],
    ['/new-orleans', /\/schedule\?market=nola$/],
    ['/events/christmas-village-12', /\/events$/],
  ] as const) {
    test(`${from} redirects permanently`, async ({ context }) => {
      const r = await context.request.get(from, { maxRedirects: 0 })
      expect(r.status()).toBe(308)
      expect(r.headers()['location']).toMatch(to)
    })
  }
  test('an unknown path is still a 404', async ({ context }) => {
    expect((await context.request.get('/no-such-old-page')).status()).toBe(404)
    expect((await context.request.get('/events/no-such-event-anywhere')).status()).toBe(404)
  })
})
