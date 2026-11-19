const DAY = 86_400_000

/** "12 min ago", "3 h ago", "Yesterday", then a date ("Nov 12"; with the year when it isn't this year). Chicago time. */
export function newsTime(iso: string, now: number): string {
  const ms = Math.max(0, now - Date.parse(iso))
  const min = Math.floor(ms / 60_000)
  if (min < 1) return 'Just now'
  if (min < 60) return `${min} min ago`
  if (ms < DAY) return `${Math.floor(min / 60)} h ago`
  if (ms < 2 * DAY) return 'Yesterday'
  const sameYear = new Date(iso).getUTCFullYear() === new Date(now).getUTCFullYear()
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) }).format(new Date(iso))
}

export const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }

export const longNewsDate = (iso: string) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(iso))

/** The time a server page renders at (pages revalidate every 10 minutes, so "3 h ago" is at most 10 minutes behind). */
export const renderTime = () => Date.now()
