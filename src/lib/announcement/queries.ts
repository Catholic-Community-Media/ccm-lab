import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { toAnnouncementPublic } from './toPublic'
import { ANNOUNCEMENT_TAG } from './types'

/** depth 1 so internal links in the text resolve. 30 s fallback revalidate covers lab seeds (payload run can't revalidate tags). */
export const getAnnouncement = unstable_cache(async () => {
  const payload = await getPayload({ config })
  return toAnnouncementPublic(await payload.findGlobal({ slug: 'announcement', depth: 1 }))
}, ['announcement-v1'], { tags: [ANNOUNCEMENT_TAG], revalidate: 30 })
