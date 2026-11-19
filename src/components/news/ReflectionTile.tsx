import { longDate } from '@/lib/news/reflection'

const part = (ymd: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(new Date(`${ymd}T12:00:00Z`))

/** Stands in for a picture on a Gospel reflection without one: the day, big, and the citation. Never Scripture text. */
export function ReflectionTile({ ymd, citation }: { ymd: string; citation: string }) {
  return (
    <div className="reflection-tile" role="img" aria-label={`${longDate(ymd)}${citation ? ` · ${citation}` : ''}`}>
      <span className="reflection-tile__weekday">{part(ymd, { weekday: 'long' })}</span>
      <span className="reflection-tile__day">{part(ymd, { day: 'numeric' })}</span>
      <span className="reflection-tile__month">{part(ymd, { month: 'long', year: 'numeric' })}</span>
      {citation ? <span className="reflection-tile__citation">{citation}</span> : null}
    </div>
  )
}
