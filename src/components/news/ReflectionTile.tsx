import { longDate } from '@/lib/news/reflection'
import { seasonVars } from '@/lib/liturgy/colors'
import type { LitColor } from '@/lib/liturgy/types'

const part = (ymd: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(new Date(`${ymd}T12:00:00Z`))

/** Stands in for a picture on a Gospel reflection without one: the day, big, and the citation. Never Scripture text. */
export function ReflectionTile({ ymd, citation, lit }: { ymd: string; citation: string; lit?: { name: string; color: LitColor } | null }) {
  return (
    <div className="reflection-tile" style={lit ? seasonVars(lit.color) : undefined} role="img" aria-label={`${longDate(ymd)}${lit ? ` · ${lit.name}` : ''}${citation ? ` · ${citation}` : ''}`}>
      {lit ? <span className="reflection-tile__lit">{lit.name}</span> : null}
      <span className="reflection-tile__weekday">{part(ymd, { weekday: 'long' })}</span>
      <span className="reflection-tile__day">{part(ymd, { day: 'numeric' })}</span>
      <span className="reflection-tile__month">{part(ymd, { month: 'long', year: 'numeric' })}</span>
      {citation ? <span className="reflection-tile__citation">{citation}</span> : null}
    </div>
  )
}
