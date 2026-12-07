import { describe, expect, it } from 'vitest'
import { isExemptPath, isLabAuthorized, isPublicHost, passcodeToken, safeNextPath } from '@/lib/labGate'

describe('passcodeToken', () => {
  it('is stable and case/whitespace-insensitive', async () => {
    expect(await passcodeToken('  Ave Maria ')).toBe(await passcodeToken('ave maria'))
  })
  it('differs for different passcodes', async () => {
    expect(await passcodeToken('a')).not.toBe(await passcodeToken('b'))
  })
})

describe('isLabAuthorized', () => {
  it('accepts the token of the configured passcode', async () => {
    expect(await isLabAuthorized(await passcodeToken('pass'), 'pass')).toBe(true)
  })
  it('rejects a missing or wrong cookie', async () => {
    expect(await isLabAuthorized(undefined, 'pass')).toBe(false)
    expect(await isLabAuthorized('garbage', 'pass')).toBe(false)
  })
  it('fails closed when no passcode is configured', async () => {
    expect(await isLabAuthorized(await passcodeToken(''), undefined)).toBe(false)
    expect(await isLabAuthorized(await passcodeToken(''), '')).toBe(false)
  })
})

describe('isExemptPath', () => {
  it.each(['/admin', '/admin/collections/users', '/api/users/me', '/_next/static/x.js', '/lab-access', '/lab-access/submit', '/robots.txt', '/favicon.ico', '/test-fixtures/tone.mp3', '/brand/ccm-logo-horizontal-black.svg', '/events.ics'])(
    'exempts %s',
    (p) => expect(isExemptPath(p)).toBe(true),
  )
  it.each(['/', '/listen', '/player', '/administrator', '/branding', '/events', '/events/submit', '/events.ics/x'])('gates %s', (p) => expect(isExemptPath(p)).toBe(false))
  it('exempts the volunteer shout-out page, not the rest of /pledge', () => {
    expect(isExemptPath('/pledge/shoutout')).toBe(true)
    expect(isExemptPath('/pledge')).toBe(false)
  })
  it('exempts /favicon.ico only, not other /favicon paths', () => {
    expect(isExemptPath('/favicon.ico')).toBe(true)
    expect(isExemptPath('/favicon-anything')).toBe(false)
  })
})

describe('safeNextPath', () => {
  it('keeps same-site paths', () => {
    expect(safeNextPath('/listen?x=1')).toBe('/listen?x=1')
  })
  it('rejects external or protocol-relative targets', () => {
    expect(safeNextPath('https://evil.example')).toBe('/')
    expect(safeNextPath('//evil.example')).toBe('/')
    expect(safeNextPath('/\\evil.example')).toBe('/')
    expect(safeNextPath(null)).toBe('/')
  })
  it('rejects embedded control characters that the URL parser would strip', () => {
    expect(safeNextPath('/\t/evil.com')).toBe('/')
    expect(safeNextPath('/\n/evil.com')).toBe('/')
    expect(safeNextPath('/\r/evil.com')).toBe('/')
  })
  it('rejects backslashes anywhere', () => {
    expect(safeNextPath('/\\evil.com')).toBe('/')
    expect(safeNextPath('/a\\b')).toBe('/')
  })
  it('keeps percent-encoded slashes same-origin', () => {
    const out = safeNextPath('/%2F/evil.com')
    expect(out.startsWith('/')).toBe(true)
    expect(out.startsWith('//')).toBe(false)
  })
  it('round-trips query and hash', () => {
    expect(safeNextPath('/listen?x=1#top')).toBe('/listen?x=1#top')
  })
})

describe('isPublicHost', () => {
  const list = 'catholiccommunityradio.org, WWW.catholiccommunityradio.org'
  it('matches a listed host, ignoring case and port', () => {
    expect(isPublicHost('catholiccommunityradio.org', list)).toBe(true)
    expect(isPublicHost('www.CatholicCommunityRadio.org:443', list)).toBe(true)
  })
  it('keeps every other host behind the gate', () => {
    expect(isPublicHost('lab.ccradio.site', list)).toBe(false)
    expect(isPublicHost('evil.catholiccommunityradio.org', list)).toBe(false)
    expect(isPublicHost('catholiccommunityradio.org.evil.example', list)).toBe(false)
  })
  it('fails closed with no host or no list', () => {
    expect(isPublicHost(null, list)).toBe(false)
    expect(isPublicHost('catholiccommunityradio.org', undefined)).toBe(false)
    expect(isPublicHost('catholiccommunityradio.org', '')).toBe(false)
    expect(isPublicHost('', ' , ')).toBe(false)
  })
})
