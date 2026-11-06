import { afterEach, describe, expect, it, vi } from 'vitest'
import { cookieSecure } from '@/lib/cookieSecure'

afterEach(() => vi.unstubAllEnvs())

describe('cookieSecure', () => {
  it('is secure in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('COOKIE_SECURE', '')
    expect(cookieSecure()).toBe(true)
  })
  it('can be turned off for the plain-http LAN lab', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('COOKIE_SECURE', 'false')
    expect(cookieSecure()).toBe(false)
  })
  it('is not secure in development', () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('COOKIE_SECURE', '')
    expect(cookieSecure()).toBe(false)
  })
})
