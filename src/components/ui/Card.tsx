import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

export type CardProps = {
  href?: string
  external?: boolean
  /** undefined = no media slot; null = empty placeholder tile. */
  media?: { src: string; alt: string } | null
  ratio?: 'media' | 'square'
  kicker?: ReactNode
  title: string
  /** Heading level for the title (default 3). */
  level?: 2 | 3 | 4
  meta?: ReactNode
  chip?: ReactNode
  variant?: 'default' | 'lead' | 'compact'
  /** Extra classes (kept for older test hooks such as .news-card--lead). */
  className?: string
  children?: ReactNode
}

/** The one card. The title link stretches over the whole card; interactive children (play buttons) sit above it. */
export function Card({ href, external, media, ratio = 'media', kicker, title, level = 3, meta, chip, variant = 'default', className, children }: CardProps) {
  const H = `h${level}` as const
  // Internal links go through next/link: a full page load would stop the persistent player.
  const link = href ? (
    external ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {title}
        <span className="visually-hidden"> (opens in new tab)</span>
      </a>
    ) : (
      <Link href={href}>{title}</Link>
    )
  ) : (
    title
  )
  return (
    <article className={`ui-card ui-card--${variant}${href ? ' ui-card--link' : ''}${className ? ` ${className}` : ''}`}>
      {media !== undefined && (
        <div className={`ui-card__media ui-card__media--${ratio}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {media ? <img src={media.src} alt={media.alt} loading="lazy" /> : <span className="ui-card__media-empty" aria-hidden="true" />}
        </div>
      )}
      <div className="ui-card__body">
        {(kicker || chip) && (
          <p className="ui-card__kicker">
            {chip}
            {kicker}
          </p>
        )}
        <H className="ui-card__title">{link}</H>
        {meta && <p className="ui-card__meta">{meta}</p>}
        {children}
      </div>
    </article>
  )
}

/** Responsive card grid; `min` is the narrowest a card may get before the grid drops a column. */
export function CardGrid({ min = '16rem', as: Tag = 'div', children }: { min?: string; as?: 'div' | 'ul'; children: ReactNode }) {
  return (
    <Tag className="ui-grid" style={{ '--ui-grid-min': min } as CSSProperties}>
      {children}
    </Tag>
  )
}
