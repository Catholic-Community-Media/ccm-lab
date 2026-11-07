/**
 * Whether auth cookies get the Secure flag. On in production, except on the LAN lab host
 * (plain http://10.10.2.249:4177), which sets COOKIE_SECURE=false — browsers drop Secure cookies over http.
 */
export function cookieSecure(): boolean {
  if (process.env.COOKIE_SECURE === 'false') return false
  return process.env.NODE_ENV === 'production'
}
