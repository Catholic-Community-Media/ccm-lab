import { getFeedStories } from '@/lib/news/queries'

export const revalidate = 600
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** RSS 2.0 of CCM's newest published stories (summary only). Exempt from the lab gate so feed readers can subscribe. */
export async function GET() {
  const site = (process.env.SITE_URL || 'https://catholiccommunityradio.org').replace(/\/+$/, '')
  const items = (await getFeedStories()).map((s) => {
    const url = `${site}${s.path}`
    return `<item><title>${esc(s.title)}</title><link>${esc(url)}</link><guid isPermaLink="true">${esc(url)}</guid><pubDate>${new Date(s.publishedAt).toUTCString()}</pubDate><description>${esc(s.summary)}</description></item>`
  })
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Catholic Community Media — News</title><link>${esc(site)}/news</link><description>Stories from Catholic Community Media</description><language>en-us</language>${items.join('')}</channel></rss>\n`
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } })
}
