import type { Endpoint, PayloadHandler } from 'payload'
import { importNowAuth, importNowDecision } from '@/lib/schedule/importNow'
// A static import is safe: runEwtnImport's graph (revalidate → next/cache, importPlan, parseEwtn) is the one jobs/importEwtn.ts
// already loaded from payload.config. Only `server-only` modules (schedule/queries) need a dynamic import.
import { runEwtnImport } from '@/lib/schedule/runEwtnImport'

type Deps = { runEwtnImport: typeof runEwtnImport; now: () => number }

export function createImportEwtnNowHandler(deps: Deps): PayloadHandler {
  let inFlight = false // one import at a time per server process
  return async (req) => {
    const user = req.user as { role?: string | null } | null
    const auth = importNowAuth(user)
    if (auth.status === 401) return Response.json({ error: 'Please sign in.' }, { status: 401 })
    if (auth.status === 403) return Response.json({ error: 'Only admins and editors can import.' }, { status: 403 })
    if (inFlight) return Response.json({ error: 'An import is already running.' }, { status: 429 })
    inFlight = true
    try {
      const g = await req.payload.findGlobal({ slug: 'ewtnSchedule' })
      const now = deps.now()
      if (importNowDecision(user, g.lastAttemptAt, now).status === 429) {
        return Response.json({ error: 'Please wait a minute before importing again.' }, { status: 429 })
      }
      // Claim the cooldown slot before touching EWTN so a second request (even on another instance) is refused.
      await req.payload.updateGlobal({ slug: 'ewtnSchedule', data: { lastAttemptAt: new Date(now).toISOString() } as never })
      try {
        const r = await deps.runEwtnImport(req.payload, { force: true })
        return Response.json({ ok: true, count: r.status === 'imported' ? r.count : 0 })
      } catch (err) {
        return Response.json({ ok: false, error: String((err as Error)?.message ?? err).slice(0, 300) }, { status: 502 })
      }
    } finally {
      inFlight = false
    }
  }
}

export const importEwtnNowEndpoint: Endpoint = {
  path: '/schedule/import-ewtn',
  method: 'post',
  handler: createImportEwtnNowHandler({ runEwtnImport, now: Date.now }),
}
