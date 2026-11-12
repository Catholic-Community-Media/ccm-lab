import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from '@/lib/site/secure'

describe('secure page passwords', () => {
  it('hashes with scrypt and verifies', async () => {
    const h = await hashPassword('Ave Maria')
    expect(h).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/)
    expect(await verifyPassword('Ave Maria', h)).toBe(true)
    expect(await verifyPassword('ave maria', h)).toBe(false)
    expect(await verifyPassword('x', 'garbage')).toBe(false)
  })
})
