import { isYmd, usccbReadingsUrl } from '@/lib/news/reflection'
import type { DayInfo, LitDay, LocalFeast, ReadingSet } from './types'

export function buildDayInfo(day: LitDay, x: { readings: ReadingSet[]; local: LocalFeast[]; reflection: string | null }): DayInfo {
  return { ...day, readings: x.readings, local: x.local, reflection: x.reflection, readingsUrl: usccbReadingsUrl(day.date) }
}

const DAY = 86_400_000
export function parseLitRange(start: string | null, end: string | null): { start: string; end: string } | { error: string } {
  if (!start || !end || !isYmd(start) || !isYmd(end)) return { error: 'start and end must be YYYY-MM-DD' }
  const span = (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY
  if (span < 1 || span > 62) return { error: 'range must be 1–62 days' }
  const y0 = +start.slice(0, 4), y1 = +end.slice(0, 4)
  if (y0 < 1970 || y1 > 2100 || y1 < 1970 || y0 > 2100) return { error: 'dates must be between 1970 and 2100' }
  return { start, end }
}
