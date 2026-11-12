import type { Endpoint } from 'payload'
import { cookieSecure } from '@/lib/cookieSecure'
import { rateLimit, unlockCookieName, unlockToken, verifyPassword } from '@/lib/site/secure'

function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return fwd || req.headers.get('x-real-ip')?.trim() || 'unknown'
}

export const securePageUnlockEndpoint: Endpoint = {
  path: '/secure-pages/:id/unlock',
  method: 'post',
  handler: async (req) => {
    const id = String((req.routeParams as { id?: string } | undefined)?.id ?? '')
    if (!/^\d+$/.test(id)) return Response.json({ error: 'Not found' }, { status: 404 })
    if (!rateLimit(`${clientIp(req as unknown as Request)}:${id}`)) {
      return Response.json({ error: 'Too many tries. Please wait a few minutes and try again.' }, { status: 429 })
    }
    let password = ''
    try {
      const b = (await (req as unknown as { json: () => Promise<unknown> }).json()) as { password?: unknown } | null
      password = typeof b?.password === 'string' ? b.password : ''
    } catch {
      /* empty body: treated as a wrong password */
    }
    const page = await req.payload
      .findByID({ collection: 'pages', id, draft: false, depth: 0, overrideAccess: true, showHiddenFields: true, disableErrors: true })
      .catch(() => null)
    const hash = page?.secure?.passwordHash
    if (!page || page.kind !== 'secure' || page.secure?.mode !== 'password' || page._status !== 'published' || page.state === 'off' || !hash) {
      return Response.json({ error: 'Not found' }, { status: 404 })
    }
    if (!password || !(await verifyPassword(password, hash))) {
      return Response.json({ error: 'That password isn’t right.' }, { status: 401 })
    }
    const token = unlockToken(page.id, hash, process.env.PAYLOAD_SECRET ?? '')
    const cookie = `${unlockCookieName(page.id)}=${token}; Path=/secure; HttpOnly; SameSite=Lax${cookieSecure() ? '; Secure' : ''}`
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': cookie, 'Cache-Control': 'private, no-store' } })
  },
}
