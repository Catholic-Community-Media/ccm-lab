import { ymdOf } from '@/lib/schedule/chicago'
import { TIERS, type Drive, type Match, type Shoutout, type Tier } from './types'

type Doc = Record<string, any>
export const ymdToStored = (ymd: string) => `${ymd}T12:00:00.000Z`
const idOf = (v: unknown) => (v && typeof v === 'object' ? Number((v as Doc).id) : Number(v))
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

export function toDrive(d: Doc): Drive {
  return {
    id: Number(d.id), name: String(d.name ?? ''), startDate: ymdOf(String(d.startDate ?? '')), endDate: ymdOf(String(d.endDate ?? '')),
    goal: num(d.goal), total: num(d.total), giftCount: num(d.giftCount),
    clubs: (d.clubs ?? []).map((c: Doc) => ({ id: c.id ?? undefined, name: String(c.name ?? ''), zeffyUrl: str(c.zeffyUrl), newMembers: num(c.newMembers) })),
    zeffyUrl: str(d.zeffyUrl),
    liveBlock: { start: d.liveBlock?.start ?? '07:00', end: d.liveBlock?.end ?? '10:00' },
    dayOverrides: (d.dayOverrides ?? []).map((o: Doc) => ({ date: ymdOf(String(o.date ?? '')), segments: (o.segments ?? []).map((s: Doc) => ({ start: s.start, end: s.end })) })),
    phoneBr: str(d.phoneBr), phoneNola: str(d.phoneNola),
    thankYou: d.thankYou === 'on' || d.thankYou === 'off' ? d.thankYou : 'auto', thankYouDays: d.thankYouDays == null ? 7 : num(d.thankYouDays),
    driveOverride: d.driveOverride === 'off' ? 'off' : 'auto', driveOverrideAt: str(d.driveOverrideAt), driveOverrideBy: str(d.driveOverrideBy),
    liveOverride: d.liveOverride === 'live' || d.liveOverride === 'off' ? d.liveOverride : 'auto', liveUntil: str(d.liveUntil),
    liveOverrideAt: str(d.liveOverrideAt), liveOverrideBy: str(d.liveOverrideBy),
    numbersUpdatedAt: str(d.numbersUpdatedAt), numbersUpdatedBy: str(d.numbersUpdatedBy),
  }
}
export function toMatch(m: Doc): Match {
  return { id: Number(m.id), drive: idOf(m.drive), sponsor: String(m.sponsor ?? ''), amount: num(m.amount), start: String(m.start), end: String(m.end),
    override: m.override === 'on' || m.override === 'off' ? m.override : 'auto', overrideUntil: str(m.overrideUntil), overrideAt: str(m.overrideAt), overrideBy: str(m.overrideBy) }
}
export function toShoutout(s: Doc): Shoutout {
  return { id: Number(s.id), drive: idOf(s.drive), firstName: String(s.firstName ?? ''), place: String(s.place ?? ''),
    tier: (TIERS as readonly string[]).includes(s.tier) ? (s.tier as Tier) : 'none', club: str(s.club), note: str(s.note), anonymous: !!s.anonymous,
    status: s.status === 'approved' || s.status === 'hidden' ? s.status : 'new', approvedAt: str(s.approvedAt), createdAt: String(s.createdAt ?? '') }
}
