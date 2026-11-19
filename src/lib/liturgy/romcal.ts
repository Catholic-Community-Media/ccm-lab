import { Romcal } from 'romcal'
import { UnitedStates_En } from '@romcal/calendar.united-states'
import { addDays } from '@/lib/schedule/chicago'
import { toLitDay, type RomcalItem } from './format'
import type { LitDay } from './types'

type Cal = Record<string, RomcalItem[]>
const pending = new Map<number, Promise<Cal>>()
const loaded = new Map<number, Cal>()

/** One Gregorian year of the US calendar, generated once per process. */
function year(y: number): Promise<Cal> {
  let p = pending.get(y)
  if (!p) {
    p = new Romcal({ localizedCalendar: UnitedStates_En }).generateCalendar(y).then((c) => { loaded.set(y, c as unknown as Cal); return c as unknown as Cal })
    p.catch(() => pending.delete(y))
    pending.set(y, p)
  }
  return p
}

const fromCal = (cal: Cal | undefined, ymd: string): LitDay | null => { const items = cal?.[ymd]; return items?.length ? toLitDay(ymd, items) : null }

export async function litDay(ymd: string): Promise<LitDay | null> {
  return fromCal(await year(+ymd.slice(0, 4)), ymd)
}

/** Every day from start up to (not including) end. */
export async function litRange(start: string, end: string): Promise<LitDay[]> {
  const out: LitDay[] = []
  for (let d = start; d < end; d = addDays(d, 1)) { const x = await litDay(d); if (x) out.push(x) }
  return out
}

export async function warmLiturgy(years: number[]): Promise<void> {
  await Promise.all(years.map(year))
}

/** For sync callers (news cards): only years already generated; otherwise null. */
export const litDayIfLoaded = (ymd: string): LitDay | null => fromCal(loaded.get(+ymd.slice(0, 4)), ymd)
