import { formatChicagoTime } from '@/lib/schedule/chicago'
import { nextLabel, nextSegment } from './state'
import type { Drive, PledgeStatus, Span } from './types'

const day = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' })
const fmtDay = (ymd: string) => day.format(new Date(`${ymd}T12:00:00Z`)).replace(',', '')

/** The dashboard's state chip: "LIVE · manual · until 10:30 AM · set by Christopher at 9:52 AM". */
export function statusLine(d: Drive, st: PledgeStatus, slots: Span[], now: number): string {
  const parts: string[] = []
  if (st.state === 'live') {
    parts.push('LIVE', st.source)
    if (st.liveUntil != null) parts.push(`until ${formatChicagoTime(st.liveUntil)}`)
  } else if (st.state === 'offAir') {
    parts.push('OFF AIR', st.source)
    const nx = nextSegment(d, slots, now)
    if (nx) parts.push(nextLabel(nx, now))
  } else if (st.state === 'ended') {
    parts.push('THANK YOU', `drive ended ${fmtDay(d.endDate)}`)
  } else {
    parts.push('OFF', `drive starts ${fmtDay(d.startDate)}`)
  }
  if (st.source === 'manual' && d.liveOverrideBy && d.liveOverrideAt) parts.push(`set by ${d.liveOverrideBy} at ${formatChicagoTime(Date.parse(d.liveOverrideAt))}`)
  return parts.join(' · ')
}
