import { DISPLAY_CHOICES, type DisplayChoice } from './types'

export const cleanName = (s: unknown): string => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '')

/** First letter of the last name (skipping leading punctuation), upper-cased. "de la Cruz" → "D". */
export function lastInitial(last: string): string {
  const m = /\p{L}/u.exec(last)
  return m ? m[0].toLocaleUpperCase('en-US') : ''
}

const isChoice = (v: unknown): v is DisplayChoice => DISPLAY_CHOICES.some((c) => c.value === v)

/** The only name ever shown publicly (spec §3): never more than the last initial. */
export function displayName(i: { firstName?: string | null; lastName?: string | null; display?: string | null }): string {
  const first = cleanName(i.firstName)
  const li = lastInitial(cleanName(i.lastName))
  const choice: DisplayChoice = isChoice(i.display) ? i.display : 'firstLast'
  if (choice === 'anonymous' || !first) return 'Anonymous'
  if (choice === 'first') return first
  if (choice === 'initials') return li ? `${lastInitial(first)}. ${li}.` : `${lastInitial(first)}.`
  return li ? `${first} ${li}.` : first
}

/** The name in every email and emailed .xlsx, whatever the website choice: "Sarah R.", or Anonymous with no first name. */
export const emailName = (i: { firstName?: string | null; lastName?: string | null }): string => displayName({ ...i, display: 'firstLast' })
