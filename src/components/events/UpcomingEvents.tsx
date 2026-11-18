import { getUpcoming } from '@/lib/events/queries'
import type { Kind } from '@/lib/events/types'
import { UpcomingList } from './UpcomingList'

/** Home's Upcoming events (server): next showing of each event, featured first. */
export async function UpcomingEvents({ count, kind, title }: { count: number; kind: Kind | null; title?: string }) {
  const items = await getUpcoming(count, kind)
  return <UpcomingList items={items} title={title} />
}
