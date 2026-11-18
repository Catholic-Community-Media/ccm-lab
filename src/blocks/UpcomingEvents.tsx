import { UpcomingList, type UpcomingItem } from '@/components/events/UpcomingList'
import { Block } from './Block'

/** Puck module: the editor shows a placeholder; the live page gets its items through hydrateLayout. */
export function UpcomingEventsBlock({ title, items, editing }: { title?: string; items?: UpcomingItem[]; editing?: boolean }) {
  if (editing) return <Block width="normal"><p className="blk-placeholder">Upcoming events appear here on the live page.</p></Block>
  return <Block width="wide"><UpcomingList items={items ?? []} title={title} /></Block>
}
