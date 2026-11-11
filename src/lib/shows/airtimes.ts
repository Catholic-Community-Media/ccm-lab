import { chicagoParts, formatChicagoTime, weekdayOf } from '@/lib/schedule/chicago'
import type { Segment } from '@/lib/schedule/types'

export type AirtimeLine = { days: string; time: string; encore: boolean }

const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const ORDER = [1, 2, 3, 4, 5, 6, 0] // Mon…Sun
const MIN_MS = 15 * 60_000

function formatDays(days: Set<number>): string {
  if (days.size === 7) return 'Daily'
  const idx = ORDER.map((d) => days.has(d))
  const parts: string[] = []
  for (let i = 0; i < 7; ) {
    if (!idx[i]) { i++; continue }
    let j = i
    while (j + 1 < 7 && idx[j + 1]) j++
    if (j - i >= 2) parts.push(`${NAMES[ORDER[i]]}–${NAMES[ORDER[j]]}`)
    else for (let k = i; k <= j; k++) parts.push(NAMES[ORDER[k]])
    i = j + 1
  }
  return parts.join(', ')
}

/** `notBefore` drops segments that began before the window (resolveSchedule clips them to its `from`, which would fake a start time). */
export function summarizeAirtimes(segments: Segment[], slug: string, notBefore = -Infinity): AirtimeLine[] {
  const groups = new Map<string, { minutes: number; time: string; encore: boolean; days: Set<number> }>()
  for (const s of segments) {
    if (s.showSlug !== slug || s.start < notBefore || s.end - s.start < MIN_MS) continue
    const p = chicagoParts(s.start)
    const encore = s.airing === 'encore'
    const key = `${p.minutes}|${encore}`
    const g = groups.get(key) ?? { minutes: p.minutes, time: formatChicagoTime(s.start), encore, days: new Set<number>() }
    g.days.add(weekdayOf(p.ymd))
    groups.set(key, g)
  }
  const first = (d: Set<number>) => Math.min(...[...d].map((x) => ORDER.indexOf(x)))
  return [...groups.values()]
    .sort((a, b) => first(a.days) - first(b.days) || a.minutes - b.minutes)
    .map((g) => ({ days: formatDays(g.days), time: g.time, encore: g.encore }))
}

export const sameAirtimes = (a: AirtimeLine[], b: AirtimeLine[]) => JSON.stringify(a) === JSON.stringify(b)
