import { richHtml } from '@/lib/richText/toHtml'
import type { LitColor } from '@/lib/liturgy/types'
import { isAnnouncementIcon } from './iconOptions'
import { isAnnouncementTone } from './toneOptions'
import type { AnnouncementPublic, AnnouncementTone } from './types'
import { announcementKey } from './visible'

/**
 * The global (read at depth ≥ 1 so internal links resolve) → the public payload, or null when switched off or empty.
 * `today` is the calendar's color for Today's liturgical color (null when unknown: falls back to Info).
 */
export function toAnnouncementPublic(g: unknown, today: LitColor | null = null): AnnouncementPublic | null {
  const d = (g ?? {}) as Record<string, unknown>
  if (d.enabled !== true) return null
  const html = richHtml(d.text)
  if (!html) return null
  const icon = isAnnouncementIcon(d.icon) ? d.icon : 'none'
  const choice = isAnnouncementTone(d.tone) ? d.tone : 'info'
  const season: LitColor | null = choice === 'violet' || choice === 'rose' || choice === 'green' ? choice : choice === 'liturgical' ? today : null
  const tone: AnnouncementTone = season ? 'season' : choice === 'urgent' || choice === 'gold' ? choice : 'info'
  const iso = (v: unknown) => (typeof v === 'string' && v ? v : null)
  return { html, icon, tone, season, startsAt: iso(d.startsAt), endsAt: iso(d.endsAt), hideDuringPledge: d.hideDuringPledge !== false, key: announcementKey(d.text, icon, choice) }
}
