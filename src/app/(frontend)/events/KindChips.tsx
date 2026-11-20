import Link from 'next/link'
import type { Kind } from '@/lib/events/types'

const CHIPS: { kind: Kind | null; label: string }[] = [{ kind: null, label: 'All' }, { kind: 'ccm', label: 'Catholic Community Media events' }, { kind: 'community', label: 'Community' }]

export const eventsHref = (path: string, o: { kind: Kind | null; month?: string | null }) => {
  const q = new URLSearchParams()
  if (o.kind) q.set('kind', o.kind)
  if (o.month) q.set('month', o.month)
  const s = q.toString()
  return s ? `${path}?${s}` : path
}

/** All · CCM events · Community — plain links so the filter works without JavaScript. */
export function KindChips({ path, kind, month }: { path: string; kind: Kind | null; month: string | null }) {
  return (
    <nav className="evchips" aria-label="Which events">
      {CHIPS.map((c) => (
        <Link key={c.label} href={eventsHref(path, { kind: c.kind, month })} className={`evchip${c.kind ? ` evchip--${c.kind}` : ''}`} aria-current={kind === c.kind ? 'page' : undefined}>{c.label}</Link>
      ))}
    </nav>
  )
}
