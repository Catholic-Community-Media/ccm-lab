import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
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
