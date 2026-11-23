'use client'
import Link from 'next/link'
import { money, percent } from '@/lib/pledge/format'
import { usePledge } from './PledgeProvider'
import { ShoutoutTicker } from './ShoutoutTicker'

/** Under the header on every page: drive progress + Give now (live/offAir), or Thank You (ended). Sticky compact thermometer on phones. */
export function PledgeBanner({ giveHref }: { giveHref: string }) {
  const p = usePledge()
  if (!p?.drive || p.state === 'off') return null
  const d = p.drive
  if (p.state === 'ended') return (
    <div className="pledge-banner pledge-banner--thanks" role="region" aria-label="Thank you" data-testid="pledge-banner">
      <p><strong>Thank You!</strong> Together we gave {money(d.total)} to {d.name}.</p>
    </div>
  )
  return (
    <>
      <div className={`pledge-banner pledge-banner--${p.state}`} role="region" aria-label="Pledge drive" data-testid="pledge-banner">
        <p>
          {p.state === 'live' ? <span className="pledge-banner__live"><span className="pledge-pulse" aria-hidden="true" />Live now</span> : null}
          <strong>{d.name} Pledge Drive</strong> · {money(d.total)} of {money(d.goal)}
        </p>
        <div className="pledge-banner__bar" aria-hidden="true"><div style={{ inlineSize: `${percent(d.total, d.goal)}%` }} /></div>
        <Link className="pledge-banner__give" href={giveHref}>Give now</Link>
      </div>
      <ShoutoutTicker />
    </>
  )
}
