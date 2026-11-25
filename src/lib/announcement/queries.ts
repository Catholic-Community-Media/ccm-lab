import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getToday } from '@/lib/liturgy/queries'
import { toAnnouncementPublic } from './toPublic'
import { ANNOUNCEMENT_TAG } from './types'

/**
 * depth 1 so internal links in the text resolve. 30 s fallback revalidate covers lab seeds (payload run can't revalidate
 * tags) and the day turning over for Today's liturgical color.
 */
export const getAnnouncement = unstable_cache(async () => {
  const payload = await getPayload({ config })
  const g = await payload.findGlobal({ slug: 'announcement', depth: 1 })
  const today = (g as { tone?: string }).tone === 'liturgical' ? ((await getToday())?.color ?? null) : null
  return toAnnouncementPublic(g, today)
}, ['announcement-v1'], { tags: [ANNOUNCEMENT_TAG], revalidate: 30 })
