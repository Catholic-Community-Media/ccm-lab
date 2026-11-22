import Link from 'next/link'

/** Starts every list of items: optional kicker, heading and a "See all" link. */
export function SectionHeader({ kicker, title, level = 2, moreHref, moreLabel = 'See all', id }: { kicker?: string; title: string; level?: 2 | 3; moreHref?: string; moreLabel?: string; id?: string }) {
  const H = `h${level}` as const
  return (
    <div className="ui-section">
      <div>
        {kicker && <p className="ui-kicker">{kicker}</p>}
        <H id={id}>{title}</H>
      </div>
      {moreHref && (
        <Link className="ui-section__more" href={moreHref}>
          {moreLabel}
          <span className="visually-hidden">: {title}</span> <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  )
}
