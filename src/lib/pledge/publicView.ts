import { zeffyEmbed, zeffyFormPath } from '@/lib/blocks/embeds'
import { activeMatch, nextLabel, nextSegment, pledgeState } from './state'
import { ANONYMOUS, LIMITS, type Drive, type Match, type PledgePublic, type Shoutout, type Span } from './types'

const iso = (ms: number | null) => (ms == null ? null : new Date(ms).toISOString())

/** The only builder of /api/pledge. Anonymous names, notes and anything not listed here never leave the server. */
export function toPublic(i: { drive: Drive | null; matches: Match[]; shoutouts: Shoutout[]; slots: Span[]; now: number; fallbackPhone: string | null }): PledgePublic {
  const st = pledgeState(i.drive, i.slots, i.now)
  const d = i.drive
  if (!d || st.state === 'off') return { state: 'off', source: 'auto', liveUntil: null, next: null, drive: null, match: null, shoutouts: [] }
  const running = st.state === 'live' || st.state === 'offAir'
  const nx = st.state === 'offAir' ? nextSegment(d, i.slots, i.now) : null
  const m = running ? activeMatch(i.matches.filter((x) => x.drive === d.id), i.now) : null
  return {
    state: st.state, source: st.source, liveUntil: iso(st.liveUntil),
    next: nx ? { start: iso(nx.start)!, end: iso(nx.end)!, label: nextLabel(nx, i.now) } : null,
    drive: {
      name: d.name, goal: d.goal, total: d.total, giftCount: d.giftCount,
      clubs: d.clubs.map((c) => ({ name: c.name, newMembers: c.newMembers, joinUrl: c.zeffyUrl ? zeffyEmbed(c.zeffyUrl) : null })),
      zeffyPath: d.zeffyUrl ? zeffyFormPath(d.zeffyUrl) : null,
      phones: { br: d.phoneBr ?? i.fallbackPhone, nola: d.phoneNola ?? i.fallbackPhone },
    },
    match: m ? { sponsor: m.match.sponsor, amount: m.match.amount, endsAt: iso(m.endsAt) } : null,
    shoutouts: running || st.state === 'ended'
      ? i.shoutouts.filter((s) => s.drive === d.id && s.status === 'approved')
        .sort((a, b) => Date.parse(b.approvedAt ?? b.createdAt) - Date.parse(a.approvedAt ?? a.createdAt))
        .slice(0, LIMITS.shoutoutsPublic)
        .map((s) => ({ id: s.id, name: s.anonymous ? ANONYMOUS : s.firstName, place: s.place, tier: s.tier, club: s.club, at: s.approvedAt ?? s.createdAt }))
      : [],
  }
}
