/** Gospel reflections are keyed by the day they're for (YYYY-MM-DD, no time zone). */
const at = (ymd: string) => new Date(`${ymd}T12:00:00Z`)
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o })
export const defaultReflectionTitle = (ymd: string) => `Gospel Reflection for ${fmt({ month: 'short', day: 'numeric', year: 'numeric' }).format(at(ymd))}`
export const longDate = (ymd: string) => fmt({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(at(ymd))
/** The USCCB daily readings page for that day (we link to Scripture; we never reproduce it). */
export const usccbReadingsUrl = (ymd: string) => `https://bible.usccb.org/bible/readings/${ymd.slice(5, 7)}${ymd.slice(8, 10)}${ymd.slice(2, 4)}.cfm`
export const reflectionPath = (ymd: string) => `/reflections/${ymd}`
export const isYmd = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(at(s).getTime()) && at(s).toISOString().slice(0, 10) === s
/** A stored date field (ISO, often at midnight UTC or noon) → its YYYY-MM-DD. */
export const ymdOfStored = (v: string | null | undefined) => (v ? String(v).slice(0, 10) : '')
