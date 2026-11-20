import type { Endpoint, PayloadRequest } from 'payload'
import { parseLitRange } from '@/lib/liturgy/merge'
import type { DayInfo } from '@/lib/liturgy/types'

export function createLitRangeHandler(load: (start: string, end: string) => Promise<DayInfo[]>) {
  return async (req: PayloadRequest): Promise<Response> => {
    const u = new URL(req.url ?? '', 'http://localhost')
    const r = parseLitRange(u.searchParams.get('start'), u.searchParams.get('end'))
    if ('error' in r) return Response.json({ error: r.error }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
    return Response.json({ days: await load(r.start, r.end) }, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=600' } })
  }
}

/** The /today month grid's data: romcal days + citations + local feasts + reflection links. */
export const litRangeEndpoint: Endpoint = {
  path: '/liturgy/range', method: 'get',
  handler: createLitRangeHandler(async (s, e) => (await import('@/lib/liturgy/queries')).getLitRange(s, e)),
}
