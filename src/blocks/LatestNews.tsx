import { LatestNews } from '@/components/news/LatestNews'
import type { NewsCard } from '@/lib/news/types'
import { Block } from './Block'

/** Puck module: the editor shows a placeholder; the live page gets its items through hydrateLayout. */
export function LatestNewsBlock({ title, items, editing }: { title?: string; items?: NewsCard[]; editing?: boolean }) {
  if (editing) return <Block width="normal"><p className="blk-placeholder">{items?.length === 0 ? 'No news yet.' : 'The latest news appears here on the live page.'}</p></Block>
  return <Block width="wide"><LatestNews title={title} items={items ?? []} /></Block>
}
