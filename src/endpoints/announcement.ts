import type { Endpoint } from 'payload'

/** GET /api/announcement: the public notice (or null). Public pages are ISR copies, so the strip re-checks this on load. */
export const announcementPublicEndpoint: Endpoint = { path: '/announcement', method: 'get', handler: async (req) => {
  const { getAnnouncement } = await import('@/lib/announcement/queries')
  const a = await getAnnouncement().catch((err: unknown) => { req.payload.logger.error(`announcement read failed: ${err instanceof Error ? err.message : err}`); return null })
  return Response.json(a, { headers: { 'Cache-Control': 'public, max-age=30, s-maxage=30' } })
} }
