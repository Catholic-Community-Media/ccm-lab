import type { LitColor } from '@/lib/liturgy/types'
import type { AnnouncementIcon } from './iconOptions'
export const ANNOUNCEMENT_TAG = 'announcement'
/** How the strip is painted: brand fills, or a liturgical color (`season` + which one). */
export type AnnouncementTone = 'info' | 'urgent' | 'gold' | 'season'
/** What the public strip needs: sanitized HTML, the rules, and a key that changes when the notice does. */
export type AnnouncementPublic = { html: string; icon: AnnouncementIcon; tone: AnnouncementTone; season: LitColor | null; startsAt: string | null; endsAt: string | null; hideDuringPledge: boolean; key: string }
