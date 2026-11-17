import type { Payload } from 'payload'

/** How long a form keeps its responses (the Gmail copies aren't touched). Purged by the purgeFormResponses cron task. */
export const KEEP_OPTIONS = [
  { label: '6 months', value: '6m' },
  { label: '1 year', value: '1y' },
  { label: '2 years', value: '2y' },
  { label: 'Forever', value: 'forever' },
] as const
export type Keep = (typeof KEEP_OPTIONS)[number]['value']
export const KEEP_DEFAULT: Keep = '1y'

const MONTHS: Record<Exclude<Keep, 'forever'>, number> = { '6m': 6, '1y': 12, '2y': 24 }

/** Responses created before this are deleted; null = keep forever. Unknown/missing values use the default. */
export function keepCutoff(keep: string | null | undefined, now: Date): Date | null {
  const k = (KEEP_OPTIONS.some((o) => o.value === keep) ? keep : KEEP_DEFAULT) as Keep
  if (k === 'forever') return null
  const d = new Date(now)
  d.setUTCMonth(d.getUTCMonth() - MONTHS[k])
  return d
}

export async function purgeFormResponses(payload: Payload, now = new Date()): Promise<{ deleted: number }> {
  const { docs } = await payload.find({ collection: 'forms', depth: 0, pagination: false, overrideAccess: true, select: { keepResponses: true } as never })
  let deleted = 0
  for (const f of docs as unknown as { id: number; keepResponses?: string | null }[]) {
    const cutoff = keepCutoff(f.keepResponses, now)
    if (!cutoff) continue
    try {
      const res = await payload.delete({
        collection: 'form-submissions', overrideAccess: true, depth: 0,
        where: { and: [{ form: { equals: f.id } }, { createdAt: { less_than: cutoff.toISOString() } }] },
      })
      deleted += res.docs.length
    } catch (err) {
      payload.logger.error({ form: f.id, err: String((err as Error)?.message ?? err) }, 'form response purge failed')
    }
  }
  if (deleted) payload.logger.info({ deleted }, 'old form responses deleted')
  return { deleted }
}
