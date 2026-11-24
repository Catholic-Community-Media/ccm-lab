import { richHtml } from '@/lib/richText/toHtml'
import { isAnnouncementIcon } from './iconOptions'
import type { AnnouncementPublic } from './types'
import { announcementKey } from './visible'

/** The global (read at depth ≥ 1 so internal links resolve) → the public payload, or null when switched off or empty. */
export function toAnnouncementPublic(g: unknown): AnnouncementPublic | null {
  const d = (g ?? {}) as Record<string, unknown>
  if (d.enabled !== true) return null
  const html = richHtml(d.text)
  if (!html) return null
  const icon = isAnnouncementIcon(d.icon) ? d.icon : 'none'
  const tone = d.tone === 'urgent' ? 'urgent' : 'info'
  const iso = (v: unknown) => (typeof v === 'string' && v ? v : null)
  return { html, icon, tone, startsAt: iso(d.startsAt), endsAt: iso(d.endsAt), hideDuringPledge: d.hideDuringPledge !== false, key: announcementKey(d.text, icon, tone) }
}
