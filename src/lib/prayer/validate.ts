import { cleanName } from './displayName'
import { hasLink } from './links'
import { DEFAULT_DISPLAY, DISPLAY_CHOICES, LIMITS, LINK_MESSAGE, type CleanIntention, type DisplayChoice } from './types'

const tooLong = (max: number) => `Please use ${max.toLocaleString('en-US')} characters or fewer.`

export function validateIntention(raw: unknown): { ok: true; data: CleanIntention } | { ok: false; errors: Record<string, string> } {
  if (!raw || typeof raw !== 'object') return { ok: false, errors: { _form: 'Something went wrong. Please try again.' } }
  const r = raw as Record<string, unknown>
  const firstName = cleanName(r.firstName)
  const lastName = cleanName(r.lastName)
  const intention = typeof r.intention === 'string' ? r.intention.replace(/\r\n?/g, '\n').trim() : ''
  const errors: Record<string, string> = {}
  if (!intention) errors.intention = 'Please write your prayer request.'
  else if (intention.length > LIMITS.intention) errors.intention = tooLong(LIMITS.intention)
  if (firstName.length > LIMITS.name) errors.firstName = tooLong(LIMITS.name)
  if (lastName.length > LIMITS.name) errors.lastName = tooLong(LIMITS.name)
  for (const [k, v] of [['firstName', firstName], ['lastName', lastName], ['intention', intention]] as const) if (!errors[k] && hasLink(v)) errors[k] = LINK_MESSAGE
  if (Object.keys(errors).length) return { ok: false, errors }
  const picked = DISPLAY_CHOICES.find((c) => c.value === r.display)?.value ?? DEFAULT_DISPLAY
  const display: DisplayChoice = firstName ? picked : 'anonymous'
  // "Don't share my name with anyone" only counts with Anonymous; the name is dropped before saving.
  if (display === 'anonymous' && r.keepPrivate === true) return { ok: true, data: { firstName: '', lastName: '', display, intention } }
  return { ok: true, data: { firstName, lastName, display, intention } }
}
