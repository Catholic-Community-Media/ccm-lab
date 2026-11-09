import type { Endpoint } from 'payload'
import { importNowDecision } from '@/lib/schedule/importNow'
// A static import is safe: runEwtnImport's graph (revalidate → next/cache, importPlan, parseEwtn) is the one jobs/importEwtn.ts
// already loaded from payload.config. Only `server-only` modules (schedule/queries) need a dynamic import.
import { runEwtnImport } from '@/lib/schedule/runEwtnImport'

export const importEwtnNowEndpoint: Endpoint = {
  path: '/schedule/import-ewtn',
  method: 'post',
  handler: async (req) => {
    const g = await req.payload.findGlobal({ slug: 'ewtnSchedule' })
    const d = importNowDecision(req.user as { role?: string | null } | null, g.lastAttemptAt, Date.now())
    if (d.status === 401) return Response.json({ error: 'Please sign in.' }, { status: 401 })
    if (d.status === 403) return Response.json({ error: 'Only admins and editors can import.' }, { status: 403 })
    if (d.status === 429) return Response.json({ error: 'Please wait a minute before importing again.' }, { status: 429 })
    try {
      const r = await runEwtnImport(req.payload, { force: true })
      return Response.json({ ok: true, count: r.status === 'imported' ? r.count : 0 })
    } catch (err) {
      return Response.json({ ok: false, error: ((err as Error).message ?? 'Import failed').slice(0, 300) }, { status: 502 })
    }
  },
}
