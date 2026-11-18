import { addDays, chicagoParts, chicagoWallToUtc } from '@/lib/schedule/chicago'
import type { PrayerSettings } from './types'

export const RANGES = [
  { value: 'since', label: 'Since the last daily list' }, { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' }, { value: 'custom', label: 'Custom dates' },
] as const
const DAY = 86_400_000
const YMD = /^\d{4}-\d{2}-\d{2}$/
const realDate = (v: string) => { if (!YMD.test(v)) return false; const d = new Date(`${v}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v }

export function resolveRange(p: { range?: string | null; from?: string | null; to?: string | null }, s: PrayerSettings, now: number) {
  const label = (v: string) => RANGES.find((r) => r.value === v)!.label
  if (p.range === 'today') return { range: 'today', label: label('today'), from: chicagoWallToUtc(chicagoParts(now).ymd, 0), to: now }
  if (p.range === '7d') return { range: '7d', label: label('7d'), from: now - 7 * DAY, to: now }
  if (p.range === '30d') return { range: '30d', label: label('30d'), from: now - 30 * DAY, to: now }
  if (p.range === 'custom' && p.from && realDate(p.from)) {
    const toYmd = p.to && realDate(p.to) && p.to >= p.from ? p.to : p.from
    return { range: 'custom', label: `${p.from} – ${toYmd}`, from: chicagoWallToUtc(p.from, 0), to: chicagoWallToUtc(addDays(toYmd, 1), 0) }
  }
  const last = s.dailyLastSentAt ? Date.parse(s.dailyLastSentAt) : NaN
  return { range: 'since', label: label('since'), from: Number.isFinite(last) ? last : now - DAY, to: now }
}
