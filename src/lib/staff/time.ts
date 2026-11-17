export function relativeTime(iso: string, now: number): string {
  const min = Math.floor(Math.max(0, now - Date.parse(iso)) / 60_000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.floor(h / 24)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

/** First name from the account name, else from the email (mary.jones@… → Mary), else "there". */
export function firstNameOf(u: { name?: string | null; email?: string | null } | null | undefined): string {
  const name = u?.name?.trim()
  if (name) return name.split(/\s+/)[0]
  const local = u?.email?.split('@')[0]?.split(/[._+-]/)[0] ?? ''
  return local ? local[0].toUpperCase() + local.slice(1) : 'there'
}

/** 'YYYY-MM-DD' → 'Fri, Nov 20' (calendar date, no time-zone shift). */
export const dayLabel = (ymd: string): string =>
  new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
