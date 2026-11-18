import type { Payload } from 'payload'
import { FILE_KEEP_DAYS } from './types'

/** Ended annual events go back to Draft (same URL) and ask for next year's date (spec §2). */
export async function revertAnnual(payload: Payload, now = Date.now()): Promise<{ reverted: number }> {
  const { docs } = await payload.find({ collection: 'events', depth: 0, limit: 100, overrideAccess: true,
    where: { and: [{ annual: { equals: true } }, { status: { equals: 'published' } }, { end: { less_than: new Date(now).toISOString() } }] } })
  for (const d of docs) await payload.update({ collection: 'events', id: d.id, overrideAccess: true, depth: 0, data: { status: 'draft', needsDate: true, featured: false } })
  return { reverted: docs.length }
}

/** Submitted files are deleted 90 days after their event ends, or when their event is gone. */
export async function purgeEventFiles(payload: Payload, now = Date.now()): Promise<{ deleted: number }> {
  const cutoff = now - FILE_KEEP_DAYS * 86_400_000
  const { docs } = await payload.find({ collection: 'eventFiles', depth: 1, limit: 200, overrideAccess: true })
  let deleted = 0
  for (const f of docs as unknown as { id: number; event?: { end?: string } | null }[]) {
    const end = f.event && typeof f.event === 'object' ? Date.parse(f.event.end ?? '') : NaN
    if (!f.event || (Number.isFinite(end) && end < cutoff)) { await payload.delete({ collection: 'eventFiles', id: f.id, overrideAccess: true }); deleted++ }
  }
  return { deleted }
}
