import type { EventDoc } from './types'

export type RegisterAction = { kind: 'link'; url: string } | { kind: 'zeffy'; embed: string; url: string } | { kind: 'form'; formId: number }
export const httpUrl = (v: unknown): string | null => {
  if (typeof v !== 'string' || !v.trim()) return null
  try { const u = new URL(v.trim()); return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null } catch { return null }
}
/** https://www.zeffy.com/[en-US/]ticketing/<slug> → its embed URL. */
export function zeffyTicketingEmbed(input: string): string | null {
  let u: URL
  try { u = new URL(input.trim()) } catch { return null }
  if (u.protocol !== 'https:' || u.hostname !== 'www.zeffy.com') return null
  const slug = u.pathname.match(/^\/(?:[a-z]{2}-[A-Z]{2}\/)?(?:embed\/)?ticketing\/([^/?#]+)/)?.[1]
  return slug ? `https://www.zeffy.com/embed/ticketing/${slug}` : null
}
const idOf = (v: unknown) => (typeof v === 'number' ? v : v && typeof v === 'object' && typeof (v as { id?: unknown }).id === 'number' ? (v as { id: number }).id : null)

/** What the Register button does. Zeffy and RSVP forms are for CCM events only. */
export function registerAction(ev: EventDoc): RegisterAction | null {
  if (ev.kind === 'ccm' && ev.register === 'zeffy') {
    const embed = ev.zeffyUrl ? zeffyTicketingEmbed(ev.zeffyUrl) : null
    return embed ? { kind: 'zeffy', embed, url: ev.zeffyUrl!.trim() } : null
  }
  if (ev.kind === 'ccm' && ev.register === 'form') {
    const formId = idOf(ev.rsvpForm)
    return formId != null ? { kind: 'form', formId } : null
  }
  const url = httpUrl(ev.registrationUrl)
  return url ? { kind: 'link', url } : null
}
