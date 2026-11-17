const TZ = 'America/Chicago'
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const partsFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ, hourCycle: 'h23', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
})

function rawParts(ms: number) {
  const p: Record<string, string> = {}
  for (const x of partsFmt.formatToParts(new Date(ms))) p[x.type] = x.value
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, wd: DAY_NAMES.indexOf(p.weekday) }
}

const pad = (n: number) => String(n).padStart(2, '0')

export function chicagoParts(ms: number): { ymd: string; weekday: number; minutes: number } {
  const p = rawParts(ms)
  return { ymd: `${p.y}-${pad(p.mo)}-${pad(p.d)}`, weekday: p.wd, minutes: p.h * 60 + p.mi }
}

/** Chicago wall time minus UTC, in ms, at instant `ms`. */
function offsetAt(ms: number): number {
  const p = rawParts(ms)
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - (ms - (ms % 60_000))
}

export function chicagoWallToUtc(ymd: string, minutes: number): number {
  const [y, m, d] = ymd.split('-').map(Number)
  const wall = Date.UTC(y, m - 1, d, 0, minutes)
  const guess = wall - offsetAt(wall)
  return wall - offsetAt(guess) // second pass settles DST edges
}

export function addDays(ymd: string, n: number): string {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}
export function weekdayOf(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}
export const ymdOf = (v: string) => v.slice(0, 10)
export function hhmmToMinutes(s: string): number {
  const [h, m] = s.split(':').map(Number)
  return h * 60 + m
}

const timeFmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })
// Newer ICU puts a narrow no-break space (U+202F) before AM/PM; normalize to a plain space.
export const formatChicagoTime = (ms: number) => timeFmt.format(new Date(ms)).replace(/[\u202f\u00a0]/g, ' ')

function label(min: number): string {
  const h = Math.floor(min / 60) % 24
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(min % 60)} ${h < 12 ? 'AM' : 'PM'}`
}
export const TIME_OPTIONS: { label: string; value: string }[] = [
  ...Array.from({ length: 96 }, (_, i) => ({ label: label(i * 15), value: `${pad(Math.floor(i / 4))}:${pad((i % 4) * 15)}` })),
  { label: '12:00 AM (midnight)', value: '24:00' },
]

/** Today's date in Chicago. Reads the clock here (not inline in a page) so callers stay free of render-time impurity. */
/** "7:00 am" for minutes after midnight — the program guide's lower-case style. */
export function wallTimeLabel(min: number): string {
  const h = Math.floor(min / 60) % 24
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(min % 60)} ${h < 12 ? 'am' : 'pm'}`
}

export const chicagoToday = (): string => chicagoParts(Date.now()).ymd
