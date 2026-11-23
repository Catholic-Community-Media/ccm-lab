'use client'
import { TIER_LABEL, type PledgePublic } from '@/lib/pledge/types'
import { usePledge } from './PledgeProvider'

type Item = PledgePublic['shoutouts'][number]
const Row = ({ s, dup }: { s: Item; dup?: boolean }) => (
  <li className="pledge-ticker__item" aria-hidden={dup ? 'true' : undefined}>
    <strong>{s.name}</strong>{s.place ? ` · ${s.place}` : ''}
    {s.tier !== 'none' ? <span className="pledge-tier">{TIER_LABEL[s.tier]}</span> : null}
    {s.club ? <span className="pledge-ticker__club"> joined {s.club}</span> : null}
  </li>
)

/** Approved shout-outs, newest first. The list is drawn twice for a seamless loop; the copy is aria-hidden and dropped under reduced motion. Notes never appear. */
export function ShoutoutTicker() {
  const p = usePledge()
  if (!p || (p.state !== 'live' && p.state !== 'offAir') || p.shoutouts.length === 0) return null
  return (
    <div className="pledge-ticker" aria-label="Thank you to our donors" data-testid="shoutout-ticker">
      <ul className="pledge-ticker__track">
        {p.shoutouts.map((s) => <Row key={s.id} s={s} />)}
        <li aria-hidden="true" className="pledge-ticker__gap" />
        {p.shoutouts.map((s) => <Row key={`dup-${s.id}`} s={s} dup />)}
      </ul>
    </div>
  )
}
