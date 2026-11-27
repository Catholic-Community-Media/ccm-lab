import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await scrypt(pw, salt, 64)
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const m = /^scrypt\$([0-9a-f]{32})\$([0-9a-f]{128})$/.exec(stored ?? '')
  if (!m) return false
  const key = await scrypt(pw, Buffer.from(m[1], 'hex'), 64)
  return timingSafeEqual(key, Buffer.from(m[2], 'hex'))
}

export const unlockCookieName = (id: number | string) => `ccm_sp_${id}`

export function unlockToken(id: number | string, passwordHash: string, secret: string): string {
  return createHmac('sha256', secret).update(`${id}:${passwordHash}`).digest('hex')
}

export function isUnlocked(cookie: string | undefined, id: number | string, passwordHash: string, secret: string): boolean {
  if (!cookie || !passwordHash) return false
  const a = Buffer.from(cookie)
  const b = Buffer.from(unlockToken(id, passwordHash, secret))
  return a.length === b.length && timingSafeEqual(a, b)
}

export function canStaffSee(user: { role?: string | null } | null | undefined, roles: string[]): boolean {
  return user?.role === 'admin' || (!!user?.role && roles.includes(user.role))
}

const WINDOW_MS = 10 * 60_000
const MAX_TRIES = 5
const attempts = new Map<string, number[]>()

/** In-memory limiter (per server process): true = allowed. Counts every call; a successful unlock clears the key (clearRateLimit). */
export function rateLimit(key: string, now = Date.now(), max = MAX_TRIES): boolean {
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= max) {
    attempts.set(key, recent)
    return false
  }
  recent.push(now)
  attempts.set(key, recent)
  if (attempts.size > 5000) for (const [k, v] of attempts) if (!v.some((t) => now - t < WINDOW_MS)) attempts.delete(k)
  return true
}

/** Forget a key's tries (after a successful unlock: only wrong guesses should add up). */
export function clearRateLimit(key: string): void {
  attempts.delete(key)
}

/** Best guess at the caller's address behind Cloudflare (droplet), Netlify or another proxy. */
export function clientIp(req: { headers: { get(name: string): string | null } }): string {
  const h = (n: string) => req.headers.get(n)?.trim()
  return (
    h('cf-connecting-ip') ||
    h('x-nf-client-connection-ip') ||
    h('x-real-ip') ||
    h('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  )
}
