import type { AnnouncementIcon } from './iconOptions'
export const ANNOUNCEMENT_TAG = 'announcement'
export type AnnouncementTone = 'info' | 'urgent'
/** What the public strip needs: sanitized HTML, the rules, and a key that changes when the notice does. */
export type AnnouncementPublic = { html: string; icon: AnnouncementIcon; tone: AnnouncementTone; startsAt: string | null; endsAt: string | null; hideDuringPledge: boolean; key: string }
