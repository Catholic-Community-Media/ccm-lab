import type { PrayerSettings, Recipient } from './types'

/** Who gets a kind of prayer email right now: nobody when everything is paused; paused people skipped; one per address. */
export function recipientsFor(s: PrayerSettings | null | undefined, kind: 'eachNew' | 'daily'): Recipient[] {
  if (!s || s.pauseAll) return []
  const seen = new Set<string>()
  const out: Recipient[] = []
  for (const r of s.recipients ?? []) {
    const key = (r.email ?? '').trim().toLowerCase()
    if (!key || !r[kind] || r.paused || seen.has(key)) continue
    seen.add(key)
    out.push({ ...r, email: key })
  }
  return out
}
