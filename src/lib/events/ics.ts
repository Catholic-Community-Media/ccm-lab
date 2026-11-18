import { addDays, chicagoWallToUtc, weekdayOf } from '@/lib/schedule/chicago'
import { dateOf, localShape } from './recur'
import type { PublicEvent } from './publicEvent'

const VTIMEZONE = ['BEGIN:VTIMEZONE', 'TZID:America/Chicago',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0600', 'TZOFFSETTO:-0500', 'TZNAME:CDT', 'DTSTART:19700308T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0600', 'TZNAME:CST', 'DTSTART:19701101T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD',
  'END:VTIMEZONE']
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const pad = (n: number) => String(n).padStart(2, '0')
const d8 = (ymd: string) => ymd.replace(/-/g, '')
const local = (ymd: string, min: number) => `${d8(ymd)}T${pad(Math.floor(min / 60))}${pad(min % 60)}00`
const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const text = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** RFC 5545 folding: ≤ 75 octets per line, continuation lines start with a space. Never splits a UTF-8 character. */
function fold(line: string): string[] {
  const enc = new TextEncoder()
  const out: string[] = []
  let cur = ''
  for (const ch of line) {
    const limit = out.length ? 74 : 75
    if (enc.encode(cur + ch).length > limit) { out.push(cur); cur = ch } else cur += ch
  }
  out.push(cur)
  return out.map((l, i) => (i ? ` ${l}` : l))
}

function vevent(e: PublicEvent, o: { siteUrl: string; now: number }): string[] {
  const s = localShape(e)
  const lines = ['BEGIN:VEVENT', `UID:event-${e.id}@catholiccommunityradio.org`, `DTSTAMP:${utc(o.now)}`]
  if (e.allDay) lines.push(`DTSTART;VALUE=DATE:${d8(s.date)}`, `DTEND;VALUE=DATE:${d8(addDays(s.date, s.span + 1))}`)
  else lines.push(`DTSTART;TZID=America/Chicago:${local(s.date, s.startMin)}`, `DTEND;TZID=America/Chicago:${local(addDays(s.date, s.span), s.endMin)}`)
  if (e.repeat !== 'none' && e.repeatUntil) {
    const until = dateOf(e.repeatUntil)!
    const untilPart = e.allDay ? d8(until) : utc(chicagoWallToUtc(addDays(until, 1), 0) - 1000)
    const by = e.repeat === 'weekly' ? '' : e.repeat === 'monthlyWeekday'
      ? `;BYDAY=${Math.ceil(Number(s.date.slice(8, 10)) / 7)}${DAYS[weekdayOf(s.date)]}` : `;BYMONTHDAY=${Number(s.date.slice(8, 10))}`
    lines.push(`RRULE:FREQ=${e.repeat === 'weekly' ? 'WEEKLY' : 'MONTHLY'}${by};UNTIL=${untilPart}`)
    if (e.skipDates.length) lines.push(e.allDay ? `EXDATE;VALUE=DATE:${e.skipDates.map(d8).join(',')}` : `EXDATE;TZID=America/Chicago:${e.skipDates.map((d) => local(d, s.startMin)).join(',')}`)
  }
  const url = `${o.siteUrl.replace(/\/$/, '')}${e.href}`
  lines.push(`SUMMARY:${text(e.title)}`)
  const where = [e.location, e.city, e.state].filter(Boolean).join(', ')
  if (where) lines.push(`LOCATION:${text(where)}`)
  lines.push(`DESCRIPTION:${text([e.summary, url].filter(Boolean).join('\n\n'))}`, `URL:${url}`, 'END:VEVENT')
  return lines
}

export function eventsToIcs(events: PublicEvent[], o: { name: string; siteUrl: string; now: number }): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Catholic Community Media//Events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${text(o.name)}`, 'X-WR-TIMEZONE:America/Chicago', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', ...VTIMEZONE,
    ...events.flatMap((e) => vevent(e, o)), 'END:VCALENDAR']
  return lines.flatMap(fold).join('\r\n') + '\r\n'
}
