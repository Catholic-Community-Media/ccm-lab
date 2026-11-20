import Link from 'next/link'
import { SEASON_COLORS } from '@/lib/liturgy/colors'
import type { DayInfo } from '@/lib/liturgy/types'

/** One liturgical day: name, rank/season/color, optional memorials, local feasts, citations, USCCB link, reflection. Never Scripture text. */
export function DayDetails({ day, heading: H = 'h2', reflectionLabel = 'Today’s reflection' }: { day: DayInfo; heading?: 'h2' | 'h3'; reflectionLabel?: string }) {
  const meta = [day.rankLabel, day.seasonLabel].filter(Boolean).join(' · ')
  return (
    <div className="litday">
      <H className="litday__name">{day.name}</H>
      <p className="litday__meta">
        <span className="litday__chip">{SEASON_COLORS[day.color].label}</span>
        {meta ? <span>{meta}</span> : null}
      </p>
      {day.optional.length ? <p className="litday__opt">or {day.optional.map((o) => `the optional memorial of ${o.name}`).join('; or ')}</p> : null}
      {day.local.map((l) => (
        <p key={`${l.where}:${l.name}`} className="litday__local"><strong>{l.where}:</strong> {l.name}{l.rankLabel ? ` · ${l.rankLabel}` : ''}{l.note ? ` (${l.note})` : ''}</p>
      ))}
      {day.readings.map((s, i) => (
        <div key={i} className="litday__readings">
          {s.label ? <p className="litday__mass">{s.label}</p> : null}
          <ul>{s.lines.map((l, j) => <li key={j}>{l.label ? <span className="litday__role">{l.label}</span> : null}{l.citation}</li>)}</ul>
        </div>
      ))}
      <p className="litday__links">
        <a href={day.readingsUrl} target="_blank" rel="noopener noreferrer">Read the day’s readings at USCCB<span aria-hidden="true"> ↗</span><span className="visually-hidden"> (opens bible.usccb.org)</span></a>
        {day.reflection ? <Link href={day.reflection}>{reflectionLabel} →</Link> : null}
      </p>
    </div>
  )
}
