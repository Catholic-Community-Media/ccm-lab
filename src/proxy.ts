import { NextResponse, type NextRequest } from 'next/server'
import { LAB_COOKIE, isExemptPath, isLabAuthorized, isPublicHost } from './lib/labGate'

const NOINDEX = 'noindex, nofollow'

function noStoreSecure(res: NextResponse, pathname: string) {
  // Secure pages must never be cached by the browser or a CDN (also set in next.config.ts).
  if (/^\/secure(\/|$)/.test(pathname)) res.headers.set('Cache-Control', 'private, no-store')
  return res
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  // Production hosts: no gate, indexable. Every other host (lab.ccradio.site) stays gated and hidden from search.
  // Page metadata can't do this per host: ISR serves one cached render to every host.
  if (isPublicHost(req.headers.get('host'), process.env.PUBLIC_HOSTS)) return noStoreSecure(NextResponse.next(), pathname)
  if (pathname === '/robots.txt') {
    return new NextResponse('User-Agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain', 'X-Robots-Tag': NOINDEX } })
  }
  const authorized = isExemptPath(pathname) || (await isLabAuthorized(req.cookies.get(LAB_COOKIE)?.value, process.env.LAB_PASSCODE))
  if (authorized) {
    const res = noStoreSecure(NextResponse.next(), pathname)
    res.headers.set('X-Robots-Tag', NOINDEX)
    return res
  }
  const url = req.nextUrl.clone()
  url.pathname = '/lab-access'
  url.search = `?next=${encodeURIComponent(pathname + search)}`
  const res = NextResponse.redirect(url)
  res.headers.set('X-Robots-Tag', NOINDEX)
  return res
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
}
