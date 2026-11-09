import type { Endpoint } from 'payload'
import { parseScheduleQuery } from '@/lib/schedule/query'
import { toJSON } from '@/lib/schedule/resolve'

export const scheduleEndpoint: Endpoint = {
  path: '/schedule',
  method: 'get',
  handler: async (req) => {
    const q = parseScheduleQuery(new URL(req.url ?? '', 'http://localhost'), Date.now())
    if ('error' in q) return Response.json({ error: q.error }, { status: 400 })
    // queries.ts is `server-only`; a static import here would break `payload run` (this file is part of payload.config).
    const { getSchedule } = await import('@/lib/schedule/queries')
    const segments = (await getSchedule(q.market, q.from, q.to)).map(toJSON)
    return Response.json(
      { market: q.market, segments },
      { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=300' } },
    )
  },
}
