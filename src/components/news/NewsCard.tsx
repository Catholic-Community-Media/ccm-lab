import Link from 'next/link'
import { hostOf, newsTime } from '@/lib/news/format'
import type { NewsCard } from '@/lib/news/types'
import { FallbackImg } from './FallbackImg'
import { ReflectionTile } from './ReflectionTile'
import './news-card.css'

export type CardSize = 'lead' | 'medium' | 'small'

/** One story card. The heading link covers the whole card (one tab stop); feed stories open the source site in a new tab. */
export function NewsCardView({ card: c, size, now, headingLevel = 3 }: { card: NewsCard; size: CardSize; now: number; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? 'h2' : 'h3'
  const link = c.external ? (
    <a href={c.href} target="_blank" rel="noopener noreferrer" className="news-card__link">
      {c.title}<span aria-hidden="true"> ↗</span><span className="visually-hidden"> (opens {hostOf(c.href) || 'another site'})</span>
    </a>
  ) : (
    <Link href={c.href} className="news-card__link">{c.title}</Link>
  )
  return (
    <article className={`news-card news-card--${size}${c.kind === 'story' ? ' news-card--ccm' : ''}`}>
      <div className="news-card__media">
        {c.image ? <FallbackImg src={c.image} alt={c.imageAlt} /> : c.reflection ? <ReflectionTile ymd={c.reflection.date} citation={c.reflection.citation} lit={c.reflection.lit} /> : null}
        {c.tag ? <span className={`news-photo-tag news-photo-tag--${c.tag.tone}`}>{c.tag.text}</span> : null}
        {c.credit ? <span className="news-photo-credit">{c.credit}</span> : null}
      </div>
      <div className="news-card__body">
        <H className="news-card__title">{link}</H>
        {size !== 'small' && c.summary ? <p className="news-card__summary">{c.summary}</p> : null}
        <p className="news-card__meta"><span className="news-card__source">{c.source}</span> · <time dateTime={c.publishedAt}>{newsTime(c.publishedAt, now)}</time></p>
      </div>
    </article>
  )
}
