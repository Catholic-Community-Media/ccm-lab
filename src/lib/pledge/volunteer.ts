import { isUnlocked, unlockToken } from '@/lib/site/secure'

export const VOLUNTEER_COOKIE = 'ccm_pledge'
export const VOLUNTEER_MAX_AGE = 12 * 3600
/** "<driveId>.<hmac>": a new passcode changes the hash, so every old cookie stops working. */
export const volunteerCookie = (driveId: number, hash: string, secret: string) => `${driveId}.${unlockToken(`pledge-${driveId}`, hash, secret)}`
export function readVolunteerCookie(value: string | undefined, driveId: number, hash: string, secret: string): boolean {
  if (!value || !hash) return false
  const [id, token] = value.split('.')
  return Number(id) === driveId && isUnlocked(token, `pledge-${driveId}`, hash, secret)
}
