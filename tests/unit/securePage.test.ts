import { describe, expect, it } from 'vitest'
import { canStaffSee, clearRateLimit, clientIp, hashPassword, isUnlocked, rateLimit, unlockToken, verifyPassword } from '@/lib/site/secure'

describe('secure page passwords', () => {
  it('hashes with scrypt and verifies', async () => {
    const h = await hashPassword('Ave Maria')
    expect(h).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/)
    expect(await verifyPassword('Ave Maria', h)).toBe(true)
    expect(await verifyPassword('ave maria', h)).toBe(false)
    expect(await verifyPassword('x', 'garbage')).toBe(false)
  })
})

describe('secure page access', () => {
  it('staff roles', () => {
    expect(canStaffSee({ role: 'editor' }, ['admin', 'editor'])).toBe(true)
    expect(canStaffSee({ role: 'events' }, ['admin', 'editor'])).toBe(false)
    expect(canStaffSee(null, ['admin'])).toBe(false)
    expect(canStaffSee({ role: 'admin' }, [])).toBe(true)
    expect(canStaffSee({ role: 'editor' }, [])).toBe(false)
  })
  it('unlock token is tied to the page and its current password', () => {
    const t = unlockToken(5, 'scrypt$aa$bb', 'secret')
    expect(isUnlocked(t, 5, 'scrypt$aa$bb', 'secret')).toBe(true)
    expect(isUnlocked(t, 6, 'scrypt$aa$bb', 'secret')).toBe(false)
    expect(isUnlocked(t, 5, 'scrypt$aa$cc', 'secret')).toBe(false)
    expect(isUnlocked(undefined, 5, 'scrypt$aa$bb', 'secret')).toBe(false)
  })
  it('rate limit: 5 tries per 10 minutes per key', () => {
    const t0 = 1_000_000
    for (let i = 0; i < 5; i++) expect(rateLimit('k', t0 + i)).toBe(true)
    expect(rateLimit('k', t0 + 10)).toBe(false)
    expect(rateLimit('k', t0 + 10 * 60_000 + 1)).toBe(true)
    expect(rateLimit('other', t0)).toBe(true)
  })
  it('rate limit: a successful unlock clears that key’s tries', () => {
    const t0 = 2_000_000
    for (let i = 0; i < 4; i++) expect(rateLimit('ok', t0 + i)).toBe(true)
    clearRateLimit('ok')
    for (let i = 0; i < 5; i++) expect(rateLimit('ok', t0 + 10 + i)).toBe(true)
    expect(rateLimit('ok', t0 + 20)).toBe(false)
  })
})

describe('clientIp', () => {
  const req = (h: Record<string, string>) => ({ headers: new Headers(h) })
  it('prefers netlify, then x-real-ip, then first x-forwarded-for', () => {
    expect(clientIp(req({ 'x-nf-client-connection-ip': '1.1.1.1', 'x-real-ip': '2.2.2.2', 'x-forwarded-for': '3.3.3.3' }))).toBe('1.1.1.1')
    expect(clientIp(req({ 'x-real-ip': '2.2.2.2', 'x-forwarded-for': '3.3.3.3' }))).toBe('2.2.2.2')
    expect(clientIp(req({ 'x-forwarded-for': '3.3.3.3, 4.4.4.4' }))).toBe('3.3.3.3')
    expect(clientIp(req({}))).toBe('unknown')
  })
  it('prefers Cloudflare’s cf-connecting-ip (droplet behind cloudflared)', () => {
    expect(clientIp(req({ 'cf-connecting-ip': '9.9.9.9', 'x-real-ip': '2.2.2.2', 'x-forwarded-for': '127.0.0.1' }))).toBe('9.9.9.9')
  })
})
