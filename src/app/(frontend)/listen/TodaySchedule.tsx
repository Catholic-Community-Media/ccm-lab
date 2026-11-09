'use client'
import Link from 'next/link'
import { chicagoParts, formatChicagoTime } from '@/lib/schedule/chicago'
import { useOnNow } from '@/lib/schedule/useOnNow'
import { usePlayer } from '@/player/PlayerProvider'

export function TodaySchedule() {
  const { market } = usePlayer()
  const { segments, current, next, now } = useOnNow(market?.key)
  if (!market || !segments) return null
  const today = chicagoParts(now).ymd
  const rest = segments.filter((s) => s.end > now && chicagoParts(s.start).ymd <= today)
  return (
    <section className="listen__box" aria-labelledby="today-on-air">
      <h2 id="today-on-air">Today on {market.name}</h2>
      <ol className="sched__list">
        {rest.map((s) => (
          <li key={s.start} className="sched__item" data-source={s.source}>
            <time dateTime={new Date(s.start).toISOString()}>{formatChicagoTime(s.start)}</time>
            <span className="sched__title">
              {s.title}
              {s.airing === 'live' ? <span className="sched__chip">Live</span> : null}
              {s === current ? <span className="sched__chip">On now</span> : null}
              {s === next ? <span className="sched__chip sched__chip--muted">Up next</span> : null}
            </span>
          </li>
        ))}
      </ol>
      <Link href={`/schedule?market=${market.key}`}>Full schedule &rarr;</Link>
    </section>
  )
}
