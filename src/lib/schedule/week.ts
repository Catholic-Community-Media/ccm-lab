import { addDays, chicagoWallToUtc, weekdayOf } from './chicago'
import type { SegmentJSON } from './types'

export type DayColumn = { ymd: string; label: string; isToday: boolean; segments: SegmentJSON[] }
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function buildWeek(segments: SegmentJSON[], startYmd: string, todayYmd: string): DayColumn[] {
  return Array.from({ length: 7 }, (_, i) => {
    const ymd = addDays(startYmd, i)
    const from = chicagoWallToUtc(ymd, 0)
    const to = chicagoWallToUtc(ymd, 1440)
    const [, m, d] = ymd.split('-').map(Number)
    return {
      ymd, label: `${DAY[weekdayOf(ymd)]} ${m}/${d}`, isToday: ymd === todayYmd,
      segments: segments.filter((s) => Date.parse(s.end) > from && Date.parse(s.start) < to),
    }
  })
}
