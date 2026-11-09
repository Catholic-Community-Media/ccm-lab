import type { TaskConfig } from 'payload'
import { safeRevalidateTag } from '@/lib/revalidate'
import { EWTN_UA, EWTN_URL, MIN_ENTRIES, isImportDue, mergeEwtnBatch } from '@/lib/schedule/importPlan'
import { parseEwtnSchedule } from '@/lib/schedule/parseEwtn'
import { SCHEDULE_TAG, type EwtnEntry } from '@/lib/schedule/types'

export const importEwtnTask: TaskConfig<'importEwtn'> = {
  slug: 'importEwtn',
  handler: async ({ req }) => {
    const { payload } = req
    const g = await payload.findGlobal({ slug: 'ewtnSchedule' })
    const now = Date.now()
    if (!isImportDue(g.importedAt, now)) return { output: {} }
    try {
      const res = await fetch(EWTN_URL, { headers: { 'user-agent': EWTN_UA }, signal: AbortSignal.timeout(20_000) })
      if (!res.ok) throw new Error(`EWTN schedule HTTP ${res.status}`)
      const entries = parseEwtnSchedule(await res.text())
      if (entries.length < MIN_ENTRIES) throw new Error(`EWTN schedule: only ${entries.length} entries parsed (page layout changed?)`)
      const merged = mergeEwtnBatch((Array.isArray(g.entries) ? g.entries : []) as EwtnEntry[], entries, now)
      await payload.updateGlobal({
        slug: 'ewtnSchedule',
        data: { entries: merged, entryCount: entries.length, importedAt: new Date(now).toISOString(), lastAttemptAt: new Date(now).toISOString(), lastError: null, consecutiveFailures: 0 } as never,
      })
      safeRevalidateTag(SCHEDULE_TAG)
      payload.logger.info({ entries: entries.length }, 'importEwtn done')
      return { output: {} }
    } catch (err) {
      await payload.updateGlobal({
        slug: 'ewtnSchedule',
        data: { lastAttemptAt: new Date(now).toISOString(), lastError: (err as Error).message.slice(0, 300), consecutiveFailures: (g.consecutiveFailures ?? 0) + 1 } as never,
      })
      throw err
    }
  },
}
