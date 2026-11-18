import { rowDate } from './recur'
import { registerAction, type RegisterAction } from './register'
import type { EventDoc, Kind, Repeat } from './types'

export type PublicEvent = {
  id: number; slug: string; title: string; kind: Kind; start: string; end: string; allDay: boolean
  repeat: Repeat; repeatUntil: string | null; skipDates: string[]
  location: string; address: string; city: string; state: string; zip: string; summary: string; descriptionHtml: string
  image: { url: string; alt: string; width: number | null; height: number | null } | null
  register: RegisterAction | null; href: string; featured: boolean; featureUntil: string | null; annual: boolean; status: 'draft' | 'published'; updatedAt: string
}

export function eventHref(ev: Pick<EventDoc, 'slug' | 'moreInfoPage'>): string {
  const p = ev.moreInfoPage
  if (p && typeof p === 'object' && p.url) return `/${p.url}`
  return `/events/${ev.slug ?? ''}`
}

/** The only shape that leaves the server for public use: an allowlist, so private fields can never leak. */
export function toPublicEvent(ev: EventDoc, descriptionHtml: string): PublicEvent {
  const img = ev.image && typeof ev.image === 'object' && ev.image.url ? ev.image : null
  return {
    id: ev.id, slug: ev.slug ?? '', title: ev.title, kind: ev.kind, start: ev.start, end: ev.end, allDay: !!ev.allDay,
    repeat: ev.repeat ?? 'none', repeatUntil: ev.repeatUntil ?? null, skipDates: (ev.skipDates ?? []).map(rowDate),
    location: ev.location ?? '', address: ev.address ?? '', city: ev.city ?? '', state: ev.state ?? '', zip: ev.zip ?? '', summary: ev.summary ?? '', descriptionHtml,
    image: img ? { url: img.url!, alt: img.alt ?? '', width: img.width ?? null, height: img.height ?? null } : null,
    register: registerAction(ev), href: eventHref(ev), featured: !!ev.featured, featureUntil: ev.featureUntil ?? null,
    annual: !!ev.annual, status: ev.status, updatedAt: ev.updatedAt ?? '',
  }
}
