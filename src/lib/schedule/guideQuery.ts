import 'server-only'
import { unstable_cache } from 'next/cache'
import { SHOWS_TAG } from '@/lib/episodes/types'
import type { TypedSegment } from './programType'
import { getScheduleInputs } from './queries'
import { mondayOf, specialsThisWeek, typicalWeekSegments, weekRangeLabel, type Special } from './typicalWeek'
import { SCHEDULE_TAG, type ScheduleMarket } from './types'

export type GuideData = { monday: string; segments: TypedSegment[]; specials: Special[]; weekLabel: string }

/**
 * The typical week (overrides excluded) and this week's specials for one market (spec §3). `todayYmd` is an
 * argument so it is part of the cache key: a new day gets a new entry. Bump the key if GuideData changes shape.
 */
export const getGuideData = unstable_cache(
  async (market: ScheduleMarket, todayYmd: string): Promise<GuideData> => {
    const inputs = await getScheduleInputs()
    const { monday, segments } = typicalWeekSegments(inputs, market, todayYmd)
    return { monday, segments, specials: specialsThisWeek(inputs.overrides, market, todayYmd), weekLabel: weekRangeLabel(mondayOf(todayYmd)) }
  },
  ['program-guide-v1'],
  { tags: [SCHEDULE_TAG, SHOWS_TAG], revalidate: 3600 },
)
