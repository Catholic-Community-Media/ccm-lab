import { addDays } from '@/lib/schedule/chicago'
import { dateOf, localShape } from './recur'
import { MAX_SERIES_DAYS, type EventDoc } from './types'

/** Field-level checks used by the collection (on `end`) — pure so the rules are tested. */
export function timingError(d: Partial<EventDoc>): string | null {
  if (!d.start || !d.end) return null
  if (Date.parse(d.end) < Date.parse(d.start)) return 'The end can’t be before the start.'
  const repeat = d.repeat ?? 'none'
  if (repeat === 'none') return null
  if (d.annual) return 'An annual event can’t also repeat.'
  const until = dateOf(d.repeatUntil)
  if (!until) return 'Choose when the repeating stops.'
  const first = localShape(d as never).date
  if (until < first) return 'The repeating has to stop after the first date.'
  if (until > addDays(first, MAX_SERIES_DAYS)) return 'A repeating event can run for two years at most.'
  return null
}
export const locationError = (d: Partial<EventDoc>): string | null =>
  d.status === 'published' && !(d.location ?? '').trim() ? 'Add a location before publishing.' : null
