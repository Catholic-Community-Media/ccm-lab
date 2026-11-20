export const KINDS = [{ value: 'community', label: 'Community' }, { value: 'ccm', label: 'Catholic Community Media event' }] as const
export type Kind = (typeof KINDS)[number]['value']
export const STATUSES = [{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }] as const
export const REPEATS = [
  { value: 'none', label: 'Doesn’t repeat' }, { value: 'weekly', label: 'Every week' },
  { value: 'monthlyWeekday', label: 'Every month on the same weekday (e.g. first Friday)' }, { value: 'monthlyDate', label: 'Every month on the same date' },
] as const
export type Repeat = (typeof REPEATS)[number]['value']
export const REGISTER_MODES = [{ value: 'link', label: 'A link (website or registration page)' }, { value: 'zeffy', label: 'Zeffy ticketing' }, { value: 'form', label: 'RSVP form on the event page' }] as const
export const SPONSORS = [
  { value: 'diocese', label: 'Diocese' }, { value: 'parish', label: 'Church Parish' }, { value: 'apostolate', label: 'Catholic Apostolate' },
  { value: 'private', label: 'Private Organization' }, { value: 'other', label: 'Other' },
] as const
export const LIMITS = { title: 150, summary: 300, text: 500, description: 10_000, phone: 30 } as const
export const EVENTS_TAG = 'events'
export const MAX_RANGE_DAYS = 62
export const MAX_SERIES_DAYS = 731
export const FILE_KEEP_DAYS = 90
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024
export const RESERVED_SLUGS: ReadonlySet<string> = new Set(['submit', 'print'])
export const EVENT_STAFF = ['admin', 'editor', 'events'] as const
export const EVENT_WRITERS = ['admin', 'editor', 'events', 'contributor'] as const
export const COPY = {
  badge: 'Hosted by Catholic Community Media',
  disclaimer: 'Opens an external site. Catholic Community Media isn’t responsible for the content or transactions of other sites.',
  formNote: 'We review every submission and may edit it or choose not to use the image.',
  thanks: 'Thank you! We’ll review your event and add it to the calendar.',
  nextYear: 'Date for next year coming soon',
} as const

/** Stored rows are `{ date }`; PublicEvent carries plain `YYYY-MM-DD` strings. Both are accepted everywhere. */
export type DateRow = { date: string } | string
export type EventTiming = { start: string; end: string; allDay?: boolean | null; repeat?: Repeat | null; repeatUntil?: string | null; skipDates?: DateRow[] | null }
export type EventDoc = EventTiming & {
  id: number; title: string; slug?: string | null; kind: Kind; status: 'draft' | 'published'
  location?: string | null; address?: string | null; city?: string | null; state?: string | null; zip?: string | null
  summary?: string | null; description?: unknown; image?: number | { id: number; url?: string | null; alt?: string | null; width?: number | null; height?: number | null } | null
  registrationUrl?: string | null; register?: 'link' | 'zeffy' | 'form' | null; zeffyUrl?: string | null; rsvpForm?: number | { id: number } | null
  moreInfoPage?: number | { id: number; url?: string | null } | null
  featured?: boolean | null; featureUntil?: string | null; annual?: boolean | null; needsDate?: boolean | null
  source?: 'staff' | 'submission' | null; createdBy?: number | { id: number } | null; detachedFrom?: number | { id: number } | null; submittedFile?: number | { id: number } | null
  submitter?: { firstName?: string | null; lastName?: string | null; email?: string | null; phone?: string | null; sponsor?: string[] | null; submittedAt?: string | null } | null
  emailStatus?: string | null; emailError?: string | null; emailAttempts?: number | null
  updatedAt?: string; createdAt?: string
}
/** One showing of an event. `end` is exclusive (all-day: midnight after the last day). */
export type Occurrence = { eventId: number; occurrenceDate: string; start: string; end: string; allDay: boolean }
export type MoveMode = 'this' | 'following' | 'all'
export type EventOps = { update?: { id: number; data: Partial<EventDoc> }; create?: Partial<EventDoc>; delete?: number }
