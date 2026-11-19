import { getFeedReflections } from '@/lib/news/queries'
import { rssXml } from '@/lib/news/rss'

export const revalidate = 600

/** RSS of the newest Gospel reflections. Exempt from the lab gate so feed readers can subscribe. */
export async function GET() {
  const site = (process.env.SITE_URL || 'https://catholiccommunityradio.org').replace(/\/+$/, '')
  const body = rssXml({ site, title: 'Catholic Community Media — Gospel Reflections', path: '/reflections', description: 'Reflections on the daily Gospel from Catholic Community Media', items: await getFeedReflections() })
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } })
}
