import { addDays, chicagoParts, chicagoWallToUtc, weekdayOf } from '@/lib/schedule/chicago'
import { dayValue, daysBetween } from './recur'
import { LIMITS, type Repeat } from './types'

/** One VEVENT from an .ics file, in Chicago wall time. All-day `endYmd` is the last day (inclusive). */
export type IcsEvent = {
  title: string; description: string; location: string; url: string
  allDay: boolean; startYmd: string; startMin: number; endYmd: string; endMin: number
  rrule: Record<string, string> | null
}

export type ImportData = {
  title: string; kind: 'community'; status: 'draft'; allDay: boolean; start: string; end: string
  repeat: Repeat; repeatUntil?: string; skipDates?: { date: string }[]
  location: string; summary: string; description: string; registrationUrl: string | null
}
export type ImportRow = { data: ImportData; notes: string[] }

const unescape = (v: string) => v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1')

/** "20261120T190000" (Chicago, or UTC with Z) or "20261120" (a date). */
function readTime(params: string, value: string): { ymd: string; min: number; date: boolean } {
  const ymd = `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`
  if (/VALUE=DATE(?!-)/.test(params) || value.length === 8) return { ymd, min: 0, date: true }
  const min = Number(value.slice(9, 11)) * 60 + Number(value.slice(11, 13))
  if (value.endsWith('Z')) {
    const p = chicagoParts(Date.parse(`${ymd}T${value.slice(9, 11)}:${value.slice(11, 13)}:${value.slice(13, 15)}Z`))
    return { ymd: p.ymd, min: p.minutes, date: false }
  }
  // TZID other than Chicago is read as Chicago: eCatholic and this site are both Central.
  return { ymd, min, date: false }
}

export function parseIcs(text: string): IcsEvent[] {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n')
  const out: IcsEvent[] = []
  let cur: Record<string, { params: string; value: string }> | null = null
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue }
    if (line === 'END:VEVENT' && cur) {
      const s = cur.DTSTART ? readTime(cur.DTSTART.params, cur.DTSTART.value) : null
      if (s) {
        const e = cur.DTEND ? readTime(cur.DTEND.params, cur.DTEND.value) : null
        // All-day DTEND is exclusive; a missing end means the same day / same time.
        const endYmd = s.date ? (e ? addDays(e.ymd, -1) : s.ymd) : (e?.ymd ?? s.ymd)
        out.push({
          title: unescape(cur.SUMMARY?.value ?? '').trim(), description: unescape(cur.DESCRIPTION?.value ?? '').trim(),
          location: unescape(cur.LOCATION?.value ?? '').trim(), url: (cur.URL?.value ?? '').trim(),
          allDay: s.date, startYmd: s.ymd, startMin: s.min, endYmd: endYmd < s.ymd ? s.ymd : endYmd, endMin: s.date ? 0 : (e?.min ?? s.min),
          rrule: cur.RRULE ? Object.fromEntries(cur.RRULE.value.split(';').map((kv) => kv.split('=') as [string, string])) : null,
        })
      }
      cur = null
      continue
    }
    if (!cur) continue
    const m = line.match(/^([A-Z-]+)((?:;[^:]*)?):(.*)$/)
    if (m && !(m[1] in cur)) cur[m[1]] = { params: m[2], value: m[3] }
  }
  return out
}

const nthOf = (ymd: string) => Math.ceil(Number(ymd.slice(8, 10)) / 7)
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

/** First two sentences, within the summary limit. */
function summaryOf(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  const sentences = flat.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [flat]
  let s = sentences.slice(0, 2).join('').trim() || flat
  if (s.length > LIMITS.summary) s = `${s.slice(0, LIMITS.summary - 1).replace(/\s+\S*$/, '')}…`
  return s
}

type Rule = { repeat: Repeat; until: string | null; note?: string }

/** The site's repeat for an RRULE, and the last date it can start on (null = the file gives no end). */
function ruleOf(ev: IcsEvent): Rule {
  const r = ev.rrule
  if (!r) return { repeat: 'none', until: null }
  const fail = (why: string): Rule => ({ repeat: 'none', until: null, note: `Repeat “${Object.entries(r).map(([k, v]) => `${k}=${v}`).join(';')}” ${why}: imported only the first date` })
  if (r.INTERVAL && r.INTERVAL !== '1') return fail('skips weeks or months')
  const startDay = DAYS[weekdayOf(ev.startYmd)]
  let repeat: Repeat
  if (r.FREQ === 'WEEKLY') {
    if (r.BYDAY && r.BYDAY !== startDay) return fail('is on more than one weekday')
    repeat = 'weekly'
  } else if (r.FREQ === 'MONTHLY') {
    const by = r.BYDAY?.match(/^(-?\d)?([A-Z]{2})$/)
    if (by) {
      const n = Number(by[1] ?? r.BYSETPOS ?? NaN)
      if (by[2] !== startDay || n !== nthOf(ev.startYmd)) return fail('doesn’t match the first date (or uses “last”)')
      repeat = 'monthlyWeekday'
    } else if (!r.BYDAY && (!r.BYMONTHDAY || Number(r.BYMONTHDAY) === Number(ev.startYmd.slice(8)))) repeat = 'monthlyDate'
    else return fail('isn’t one the calendar has')
  } else return fail('isn’t weekly or monthly')

  if (r.COUNT) {
    const n = Number(r.COUNT) - 1
    return { repeat, until: repeat === 'weekly' ? addDays(ev.startYmd, 7 * n) : lastMonthly(ev.startYmd, repeat, n) }
  }
  if (r.UNTIL) {
    const u = readTime(r.UNTIL.endsWith('Z') || r.UNTIL.length === 8 ? '' : ';TZID', r.UNTIL)
    // An occurrence starting after UNTIL's time that day doesn't count.
    return { repeat, until: !u.date && !ev.allDay && u.min < ev.startMin ? addDays(u.ymd, -1) : u.ymd }
  }
  return { repeat, until: null }
}

function lastMonthly(start: string, repeat: Repeat, n: number): string {
  const d = new Date(`${start}T12:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + n, 1)
  const ym = d.toISOString().slice(0, 7)
  if (repeat === 'monthlyDate') return `${ym}-${start.slice(8)}`
  const first = weekdayOf(`${ym}-01`)
  return `${ym}-${String(1 + ((weekdayOf(start) - first + 7) % 7) + (nthOf(start) - 1) * 7).padStart(2, '0')}`
}

const iso = (ymd: string, min: number) => new Date(chicagoWallToUtc(ymd, min)).toISOString()
const sameTimes = (a: IcsEvent, b: IcsEvent) => a.allDay === b.allDay && a.startMin === b.startMin && a.endMin === b.endMin && daysBetween(a.startYmd, a.endYmd) === daysBetween(b.startYmd, b.endYmd)

/**
 * What to create from an .ics export (eCatholic's in particular): exact duplicates dropped, consecutive all-day days
 * joined, split weekly runs of one event joined with the gap weeks skipped, past events left out. All drafts.
 */
export function planImport(events: IcsEvent[], today: string): { rows: ImportRow[]; merged: string[]; skipped: string[] } {
  const merged: string[] = []
  const skipped: string[] = []
  const byTitle = new Map<string, IcsEvent[]>()
  for (const e of events) byTitle.set(e.title, [...(byTitle.get(e.title) ?? []), e])

  const rows: ImportRow[] = []
  for (const [title, all] of byTitle) {
    const key = (e: IcsEvent) => JSON.stringify([e.allDay, e.startYmd, e.startMin, e.endYmd, e.endMin, e.rrule])
    const unique = [...new Map(all.map((e) => [key(e), e])).values()].sort((a, b) => (a.startYmd + a.startMin).localeCompare(b.startYmd + b.startMin))
    if (unique.length < all.length) merged.push(`${title}: ${all.length} identical entries → ${unique.length}`)

    const groups: { first: IcsEvent; lastYmd: string; rule: Rule; skip: string[] }[] = []
    for (const e of unique) {
      const rule = ruleOf(e)
      const prev = groups.at(-1)
      // Consecutive all-day days of a one-off event → one multi-day event.
      if (prev && e.allDay && prev.first.allDay && prev.rule.repeat === 'none' && rule.repeat === 'none' && e.startYmd === addDays(prev.lastYmd, 1)) {
        prev.lastYmd = e.endYmd
        merged.push(`${title}: ${e.startYmd} joined to the days before`)
        continue
      }
      // Another weekly run of the same event (same weekday and times) → one series, gap weeks skipped.
      if (prev && rule.repeat === 'weekly' && prev.rule.repeat === 'weekly' && prev.rule.until && sameTimes(prev.first, e)
        && weekdayOf(e.startYmd) === weekdayOf(prev.first.startYmd) && e.startYmd > prev.rule.until) {
        for (let d = addDays(prev.rule.until, 7); d < e.startYmd; d = addDays(d, 7)) prev.skip.push(d)
        prev.rule = { ...prev.rule, until: rule.until }
        merged.push(`${title}: weekly runs joined (skipping ${prev.skip.join(', ') || 'nothing'})`)
        continue
      }
      groups.push({ first: e, lastYmd: e.allDay ? e.endYmd : e.startYmd, rule, skip: [] })
    }

    for (const g of groups) {
      const e = g.first
      const notes: string[] = []
      if (g.rule.note) notes.push(g.rule.note)
      let until = g.rule.until
      if (g.rule.repeat !== 'none' && !until) {
        until = addDays(e.startYmd, 365)
        notes.push('No end date in the file: repeats for one year')
      }
      const last = g.rule.repeat === 'none' ? (e.allDay ? g.lastYmd : e.endYmd) : until!
      if (last < today) { skipped.push(`${title} (${e.startYmd}): already over`); continue }
      const span = daysBetween(e.startYmd, e.allDay ? g.lastYmd : e.endYmd)
      const data: ImportData = {
        title: title.slice(0, LIMITS.title), kind: 'community', status: 'draft', allDay: e.allDay,
        start: iso(e.startYmd, e.startMin),
        end: e.allDay ? iso(addDays(e.startYmd, span), 0) : iso(e.endYmd, e.endMin),
        repeat: g.rule.repeat, location: e.location.slice(0, LIMITS.text), summary: summaryOf(e.description),
        description: e.description.slice(0, LIMITS.description), registrationUrl: /^https?:\/\//.test(e.url) ? e.url : null,
      }
      if (g.rule.repeat !== 'none') {
        data.repeatUntil = dayValue(until!)
        if (g.skip.length) data.skipDates = g.skip.map((d) => ({ date: dayValue(d) }))
      }
      if (!data.location) notes.push('Add a location before publishing')
      rows.push({ data, notes })
    }
  }
  rows.sort((a, b) => a.data.start.localeCompare(b.data.start))
  return { rows, merged, skipped }
}
