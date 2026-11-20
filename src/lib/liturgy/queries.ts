import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { addDays, chicagoToday } from '@/lib/schedule/chicago'
import { reflectionPath, ymdOfStored } from '@/lib/news/reflection'
import { NEWS_TAG } from '@/lib/news/types'
import { readingsFor } from './lectionary'
import { localFor, type LocalRow } from './local'
import { buildDayInfo } from './merge'
import { litRange } from './romcal'
import { LITURGY_TAG, type DayInfo } from './types'

const getLocalRows = unstable_cache(async (): Promise<LocalRow[]> => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'localObservances', where: { active: { equals: true } }, limit: 500, depth: 0, overrideAccess: true })
  return res.docs as unknown as LocalRow[]
}, ['liturgy-local-v1'], { tags: [LITURGY_TAG], revalidate: 3600 })

/** Dates (YYYY-MM-DD) that have a published, live Gospel reflection. */
const getReflectionDates = unstable_cache(async (start: string, end: string): Promise<string[]> => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'newsStories', limit: 100, depth: 0, overrideAccess: false, select: { reflectionDate: true },
    where: { and: [{ type: { equals: 'reflection' } }, { reflectionDate: { greater_than_equal: `${start}T00:00:00.000Z`, less_than: `${end}T00:00:00.000Z` } }] } })
  return (res.docs as { reflectionDate?: string | null }[]).map((d) => ymdOfStored(d.reflectionDate)).filter(Boolean)
}, ['liturgy-reflections-v1'], { tags: [NEWS_TAG], revalidate: 600 })

export async function getLitRange(start: string, end: string): Promise<DayInfo[]> {
  const [days, rows, refl] = await Promise.all([litRange(start, end), getLocalRows(), getReflectionDates(start, end)])
  const have = new Set(refl)
  return days.map((d) => buildDayInfo(d, { readings: readingsFor(d.date), local: localFor(rows, d.date), reflection: have.has(d.date) ? reflectionPath(d.date) : null }))
}

export async function getToday(): Promise<DayInfo | null> {
  try {
    const t = chicagoToday()
    return (await getLitRange(t, addDays(t, 1)))[0] ?? null
  } catch (e) {
    console.error('[liturgy] getToday', e)
    return null
  }
}
