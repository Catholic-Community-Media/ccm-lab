import { ValidationError, type CollectionBeforeChangeHook } from 'payload'
import { findOverlaps, type Airtime, type ShowWithAirtimes } from './airtimes'

/** Refuses a save whose airtimes overlap another show's (spec §3). The slot-move script passes context.skipAirtimeOverlap and reports instead. */
export const airtimeOverlapHook: CollectionBeforeChangeHook = async ({ data, originalDoc, req, context }) => {
  if (context?.skipAirtimeOverlap) return data
  if (data?.airtimes === undefined) return data
  const airtimes = (data.airtimes ?? []) as Airtime[]
  if (!airtimes.length) return data
  const { docs } = await req.payload.find({ collection: 'shows', depth: 0, pagination: false, overrideAccess: true, select: { name: true, slug: true, airtimes: true } as never, req })
  const problems = findOverlaps({ showId: (originalDoc?.id as number | undefined) ?? null, showName: String(data?.name ?? originalDoc?.name ?? 'This show'), airtimes }, docs as unknown as ShowWithAirtimes[])
  if (problems.length) throw new ValidationError({ errors: problems.map((message) => ({ path: 'airtimes', message })) })
  return data
}
