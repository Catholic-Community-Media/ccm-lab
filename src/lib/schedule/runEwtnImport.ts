import type { Payload } from 'payload'
import { safeRevalidateTag } from '@/lib/revalidate'
import { EWTN_UA, EWTN_URL, MIN_ENTRIES, isImportDue, mergeEwtnBatch } from './importPlan'
import { ensureShowStubs, refreshEwtnRecent, syncOffAir } from '@/lib/shows/ewtnSync'
import { parseEwtnSchedule } from './parseEwtn'
import { SCHEDULE_TAG, type EwtnEntry } from './types'

export type EwtnImportResult = { status: 'imported'; count: number } | { status: 'skipped' }

/** Fetch + merge the EWTN schedule. `force` ignores the nightly "due" check. Records success/failure on the global; rethrows failures. */
export async function runEwtnImport(
  payload: Payload,
  opts: { force?: boolean; fetchImpl?: typeof fetch; now?: number } = {},
): Promise<EwtnImportResult> {
  const g = await payload.findGlobal({ slug: 'ewtnSchedule' })
  const now = opts.now ?? Date.now()
  if (!opts.force && !isImportDue(g.importedAt, now)) return { status: 'skipped' }
  const doFetch = opts.fetchImpl ?? fetch
  try {
    const res = await doFetch(EWTN_URL, { headers: { 'user-agent': EWTN_UA }, signal: AbortSignal.timeout(20_000) })
    if (!res.ok) throw new Error(`EWTN schedule HTTP ${res.status}`)
    const entries = parseEwtnSchedule(await res.text())
    if (entries.length < MIN_ENTRIES) throw new Error(`EWTN schedule: only ${entries.length} entries parsed (page layout changed?)`)
    const merged = mergeEwtnBatch((Array.isArray(g.entries) ? g.entries : []) as EwtnEntry[], entries, now)
    await payload.updateGlobal({
      slug: 'ewtnSchedule',
      data: { entries: merged, entryCount: entries.length, importedAt: new Date(now).toISOString(), lastAttemptAt: new Date(now).toISOString(), lastError: null, consecutiveFailures: 0 } as never,
    })
    safeRevalidateTag(SCHEDULE_TAG)
    try { await ensureShowStubs(payload, entries, doFetch) } catch (err) { payload.logger.error({ err }, 'show stubs failed') }
    try { await syncOffAir(payload, entries, now) } catch (err) { payload.logger.error({ err }, 'off-air sync failed') }
    try { await refreshEwtnRecent(payload, { fetchImpl: doFetch, now }) } catch (err) { payload.logger.error({ err }, 'EWTN episodes refresh failed') }
    payload.logger.info({ entries: entries.length }, 'importEwtn done')
    return { status: 'imported', count: entries.length }
  } catch (err) {
    try {
      await payload.updateGlobal({
        slug: 'ewtnSchedule',
        data: { lastAttemptAt: new Date(now).toISOString(), lastError: String((err as Error)?.message ?? err).slice(0, 300), consecutiveFailures: (g.consecutiveFailures ?? 0) + 1 } as never,
      })
    } catch (recordErr) {
      payload.logger.error({ err: recordErr }, 'importEwtn: could not record the failure')
    }
    throw err
  }
}
