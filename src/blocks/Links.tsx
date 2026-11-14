import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'
import { safeHref } from './Buttons'

export type LinkItem = { label?: string; href?: string; description?: string }

export function LinksBlock({ title, items = [], width }: { title?: string; items?: LinkItem[]; width?: Width }) {
  const shown = items.filter((i) => i.label && safeHref(i.href))
  if (!shown.length) return null
  return (
    <Block width={width} className="blk-links">
      {title ? <h2>{title}</h2> : null}
      <ul>
        {shown.map((i, n) => (
          <li key={n}>
            <a href={safeHref(i.href)!}>{i.label}</a>
            {i.description ? <p>{i.description}</p> : null}
          </li>
        ))}
      </ul>
    </Block>
  )
}
