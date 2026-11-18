import { getFeedEvents } from '@/lib/events/queries'
import { eventsToIcs } from '@/lib/events/ics'

const NAMES = { ccm: 'Catholic Community Media — CCM events', community: 'Catholic Community Media — Community events' } as const

/** Read-only subscribe feed (spec §5). Exempt from the lab gate; published events only. */
export async function GET(req: Request) {
  const kind = new URL(req.url).searchParams.get('kind')
  const k = kind === 'ccm' || kind === 'community' ? kind : null
  const body = eventsToIcs(await getFeedEvents(k), { name: k ? NAMES[k] : 'Catholic Community Media — Events', siteUrl: process.env.SITE_URL || 'https://catholiccommunityradio.org', now: Date.now() })
  return new Response(body, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'public, max-age=900' } })
}
