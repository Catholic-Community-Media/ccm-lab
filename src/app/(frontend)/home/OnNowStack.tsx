'use client'
import Link from 'next/link'
import { useOnNow } from '@/lib/schedule/useOnNow'
import { usePlayer } from '@/player/PlayerProvider'

const timeFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' })

/** Now / Up next / Later for the chosen station's schedule (Penpot "Today" column). */
export function OnNowStack() {
  const { market } = usePlayer()
  const { current, next, segments } = useOnNow(market?.key)
  const later = next && segments ? segments[segments.indexOf(next) + 1] : undefined
  if (!segments) return <div className="onnow" aria-busy="true" />
  return (
    <div className="onnow">
      <ol className="onnow__list" aria-label="On the air today">
        {current && (
          <li className="onnow__item onnow__item--now">
            <p className="onnow__when"><span className="onnow__now">Now</span></p>
            <p className="onnow__title">{current.title}</p>
            <p className="onnow__meta">{current.host ? `with ${current.host} · ` : ''}until {timeFmt.format(current.end)}</p>
          </li>
        )}
        {next && (
          <li className="onnow__item">
            <p className="onnow__when">Up next at {timeFmt.format(next.start)}</p>
            <p className="onnow__title">{next.title}</p>
          </li>
        )}
        {later && (
          <li className="onnow__item">
            <p className="onnow__when">Later at {timeFmt.format(later.start)}</p>
            <p className="onnow__title">{later.title}</p>
          </li>
        )}
      </ol>
      <Link className="onnow__full" href="/schedule">View full schedule</Link>
    </div>
  )
}
