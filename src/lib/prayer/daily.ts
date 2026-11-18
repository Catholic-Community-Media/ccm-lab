import { chicagoParts, chicagoWallToUtc, hhmmToMinutes, TIME_OPTIONS } from '@/lib/schedule/chicago'
import type { PrayerSettings } from './types'

export const DAILY_TIME_OPTIONS = TIME_OPTIONS.filter((o) => /:(00|30)$/.test(o.value) && o.value !== '24:00')
export const DEFAULT_DAILY_TIME = '05:00'
const DAY = 86_400_000

/** The window the daily list should send now, or null. Window ends at today's scheduled time; starts at the last send (or 24 h earlier on the first run). */
export function dailyWindow(s: PrayerSettings, now: number): { from: number; to: number } | null {
  if (!s.dailyOn || s.pauseAll) return null
  const to = chicagoWallToUtc(chicagoParts(now).ymd, hhmmToMinutes(s.dailyTime || DEFAULT_DAILY_TIME))
  if (now < to) return null
  const last = s.dailyLastSentAt ? Date.parse(s.dailyLastSentAt) : NaN
  if (Number.isFinite(last) && last >= to) return null
  return { from: Number.isFinite(last) ? last : to - DAY, to }
}
