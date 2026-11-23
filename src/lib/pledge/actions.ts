import { chicagoParts, chicagoWallToUtc, hhmmToMinutes } from '@/lib/schedule/chicago'
import { activeMatch, autoSpans, liveInfo } from './state'
import { ymdToStored } from './normalize'
import type { Drive, Match, Span } from './types'

export type LiveAction = { kind: 'goLive' } | { kind: 'extend'; minutes: number } | { kind: 'until'; time: string } | { kind: 'end' } | { kind: 'auto' }
export type DriveAction = 'start' | 'end' | 'auto'
export type MatchAction = { kind: 'start' } | { kind: 'extend'; minutes: number } | { kind: 'until'; time: string } | { kind: 'end' } | { kind: 'auto' }
type Result = { ok: true; patch: Record<string, unknown> } | { ok: false; error: string }

const iso = (ms: number) => new Date(ms).toISOString()
const MINUTES = [15, 30, 60]
const LATER = 'Pick a time later than now.'
function untilTime(time: string, now: number): number | null {
  if (!/^\d\d:\d\d$/.test(time)) return null
  const t = chicagoWallToUtc(chicagoParts(now).ymd, hhmmToMinutes(time))
  return t > now ? t : null
}

export function liveActionPatch(d: Drive, slots: Span[], a: LiveAction, now: number, by: string): Result {
  const stamp = { liveOverrideAt: iso(now), liveOverrideBy: by }
  switch (a.kind) {
    case 'goLive': return { ok: true, patch: { liveOverride: 'live', liveUntil: null, ...stamp } }
    case 'extend': {
      if (!MINUTES.includes(a.minutes)) return { ok: false, error: 'Extend by 15, 30 or 60 minutes.' }
      const cur = liveInfo(d, slots, now)
      const base = cur.on && cur.until != null ? cur.until : now
      return { ok: true, patch: { liveOverride: 'live', liveUntil: iso(base + a.minutes * 60_000), ...stamp } }
    }
    case 'until': {
      const t = untilTime(a.time, now)
      return t == null ? { ok: false, error: LATER } : { ok: true, patch: { liveOverride: 'live', liveUntil: iso(t), ...stamp } }
    }
    case 'end': {
      const seg = autoSpans(d, slots, chicagoParts(now).ymd).find((s) => s.start <= now && now < s.end)
      return { ok: true, patch: seg ? { liveOverride: 'off', liveUntil: iso(seg.end), ...stamp } : { liveOverride: 'auto', liveUntil: null, ...stamp } }
    }
    case 'auto': return { ok: true, patch: { liveOverride: 'auto', liveUntil: null, ...stamp } }
  }
}

export function driveActionPatch(d: Drive, a: DriveAction, now: number, by: string): Result {
  const t = chicagoParts(now).ymd
  const stamp = { driveOverrideAt: iso(now), driveOverrideBy: by }
  if (a === 'start') return { ok: true, patch: { startDate: ymdToStored(d.startDate < t ? d.startDate : t), endDate: ymdToStored(d.endDate > t ? d.endDate : t), driveOverride: 'auto', ...stamp } }
  if (a === 'end') {
    if (t < d.startDate) return { ok: false, error: 'This drive hasn’t started yet.' }
    return { ok: true, patch: { endDate: ymdToStored(d.endDate < t ? d.endDate : t), driveOverride: 'off', ...stamp } }
  }
  return { ok: true, patch: { driveOverride: 'auto', ...stamp } }
}

export function matchActionPatch(m: Match, a: MatchAction, now: number, by: string): Result {
  const stamp = { overrideAt: iso(now), overrideBy: by }
  switch (a.kind) {
    case 'start': return { ok: true, patch: { override: 'on', overrideUntil: null, ...stamp } }
    case 'extend': {
      if (!MINUTES.includes(a.minutes)) return { ok: false, error: 'Extend by 15, 30 or 60 minutes.' }
      const cur = activeMatch([m], now)
      const base = cur?.endsAt ?? now
      return { ok: true, patch: { override: 'on', overrideUntil: iso(base + a.minutes * 60_000), ...stamp } }
    }
    case 'until': {
      const t = untilTime(a.time, now)
      return t == null ? { ok: false, error: LATER } : { ok: true, patch: { override: 'on', overrideUntil: iso(t), ...stamp } }
    }
    case 'end': return { ok: true, patch: { override: 'off', overrideUntil: iso(Math.max(now, Date.parse(m.end))), ...stamp } }
    case 'auto': return { ok: true, patch: { override: 'auto', overrideUntil: null, ...stamp } }
  }
}

export const DEFAULT_CLUBS = ['Coffee Club', 'St. Carlo Acutis Club', 'Blessed Fulton Sheen Circle']
/** "New drive": copy the settings that carry over; numbers, overrides and dates start fresh. */
export function newDriveData(prev: Drive | null, input: { name: string; startDate: string; endDate: string }) {
  return {
    name: input.name, startDate: ymdToStored(input.startDate), endDate: ymdToStored(input.endDate),
    goal: prev?.goal ?? 25000, total: 0, giftCount: 0,
    clubs: prev?.clubs.length ? prev.clubs.map((c) => ({ name: c.name, zeffyUrl: c.zeffyUrl, newMembers: 0 })) : DEFAULT_CLUBS.map((name) => ({ name, zeffyUrl: null, newMembers: 0 })),
    zeffyUrl: prev?.zeffyUrl ?? null, liveBlock: prev?.liveBlock ?? { start: '07:00', end: '10:00' },
    phoneBr: prev?.phoneBr ?? null, phoneNola: prev?.phoneNola ?? null, thankYou: 'auto' as const, thankYouDays: prev?.thankYouDays ?? 7,
  }
}
