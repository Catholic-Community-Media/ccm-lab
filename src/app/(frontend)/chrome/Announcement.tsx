import { AnnouncementBar } from '@/components/announcement/AnnouncementBar'
import { getAnnouncement } from '@/lib/announcement/queries'

/** Header's bottom row. Always mounts the client bar (even with no notice) so a notice added after this ISR copy still appears. */
export async function Announcement() {
  // Optional chrome: a database error here must not take down every page.
  const a = await getAnnouncement().catch((err: unknown) => {
    console.error('[Announcement] skipped:', err instanceof Error ? err.message : err)
    return null
  })
  return <AnnouncementBar initial={a} renderedAt={new Date().getTime()} />
}
