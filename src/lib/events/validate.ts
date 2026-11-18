import { addDays } from '@/lib/schedule/chicago'
import { dateOf, localShape } from './recur'
import { MAX_SERIES_DAYS, type EventDoc } from './types'

/** Shown on End: the times themselves. */
export function endError(d: Partial<EventDoc>): string | null {
  if (!d.start || !d.end) return null
  return Date.parse(d.end) < Date.parse(d.start) ? 'The end can’t be before the start.' : null
}

/** Shown on Repeat until (the field staff have to fix), so the error lights up next to it. */
export function repeatError(d: Partial<EventDoc>): string | null {
  if (!d.start) return null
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

/** Every timing rule, first problem first (used by tests and any caller that wants one message). */
export const timingError = (d: Partial<EventDoc>): string | null => endError(d) ?? repeatError(d)

export const locationError = (d: Partial<EventDoc>): string | null =>
  d.status === 'published' && !(d.location ?? '').trim() ? 'Add a location before publishing.' : null
