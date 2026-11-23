export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
export const percent = (total: number, goal: number) => (goal > 0 ? Math.min(100, Math.floor((total * 100) / goal)) : 0)
export function countdown(endsAt: string | null, now: number): string {
  if (!endsAt) return 'happening now'
  const min = Math.floor((Date.parse(endsAt) - now) / 60_000)
  if (min < 1) return 'less than a minute left'
  const h = Math.floor(min / 60), m = min % 60
  return h ? `${h} hr ${m} min left` : `${m} min left`
}
