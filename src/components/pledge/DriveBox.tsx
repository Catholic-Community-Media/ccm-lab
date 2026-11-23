'use client'
import { useEffect, useState } from 'react'
import { countdown, money, percent } from '@/lib/pledge/format'
import type { PledgePublic } from '@/lib/pledge/types'
import { JoinPill } from './JoinPill'

/** Thermometer + active match + club counts with JOIN pills (spec §5). */
export function DriveBox({ p, compact = false }: { p: PledgePublic; compact?: boolean }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t) }, [])
  const d = p.drive!
  const pct = percent(d.total, d.goal)
  return (
    <section className={`pledge-box${compact ? ' pledge-box--compact' : ''}`} aria-label="Pledge drive progress" data-testid="drive-box">
      <div className="pledge-thermo" role="meter" aria-valuemin={0} aria-valuemax={d.goal} aria-valuenow={d.total} aria-label={`${money(d.total)} of ${money(d.goal)} goal`}>
        <div className="pledge-thermo__fill" style={{ inlineSize: `${pct}%` }} />
      </div>
      <p className="pledge-box__total"><strong>{money(d.total)}</strong> of {money(d.goal)} goal · {d.giftCount.toLocaleString('en-US')} gifts</p>
      {p.match ? (
        <p className="pledge-box__match" data-testid="pledge-match"><strong>{p.match.sponsor}</strong> will match every gift up to {money(p.match.amount)} · <strong>{countdown(p.match.endsAt, now)}</strong></p>
      ) : null}
      {d.clubs.length ? (
        <div className="pledge-clubs">
          <h3 className="pledge-clubs__title">New club members this drive</h3>
          <ul>
            {d.clubs.map((c) => (
              <li key={c.name} className="pledge-clubs__row">
                <span className="pledge-clubs__count">{c.newMembers}</span>
                <span className="pledge-clubs__name">{c.name}</span>
                {c.joinUrl ? <JoinPill club={c.name} src={c.joinUrl} /> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
