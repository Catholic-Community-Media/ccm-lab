import { getFeedStories } from '@/lib/news/queries'
import { rssXml } from '@/lib/news/rss'

export const revalidate = 600

/** RSS 2.0 of CCM's newest published news stories (summary only). Exempt from the lab gate so feed readers can subscribe. */
export async function GET() {
  const site = (process.env.SITE_URL || 'https://catholiccommunityradio.org').replace(/\/+$/, '')
  const body = rssXml({ site, title: 'Catholic Community Media — News', path: '/news', description: 'Stories from Catholic Community Media', items: await getFeedStories() })
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } })
}
