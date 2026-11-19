import Link from 'next/link'
import { renderTime } from '@/lib/news/format'
import type { NewsCard } from '@/lib/news/types'
import { NewsCardView } from './NewsCard'

/** Home's Latest news and the Latest news module. Renders nothing when there's no news. */
export function LatestNews({ title, items, moreHref = '/news' }: { title?: string; items: NewsCard[]; moreHref?: string }) {
  if (!items.length) return null
  const now = renderTime()
  const heading = title || 'Latest news'
  return (
    <section className="latest-news" aria-label={heading}>
      <div className="latest-news__head">
        <h2>{heading}</h2>
        <Link href={moreHref} className="latest-news__more">More news →</Link>
      </div>
      <div className="latest-news__cards">{items.map((c) => <NewsCardView key={c.key} card={c} size="small" now={now} />)}</div>
    </section>
  )
}
