import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'
import { safeHref } from '@/lib/blocks/links'
import { blockWarning } from '@/lib/blocks/warnings'
import { Warning } from './Warning'

export type LinkItem = { label?: string; href?: string; description?: string }

export function LinksBlock({ title, items = [], width, editing }: { title?: string; items?: LinkItem[]; width?: Width; editing?: boolean }) {
  const shown = items.filter((i) => i.label && safeHref(i.href))
  const warning = editing ? blockWarning('Links', { items }) : null
  if (!shown.length) return warning ? <Block width={width}><Warning text={warning} /></Block> : null
  return (
    <Block width={width} className="blk-links">
      {warning ? <Warning text={warning} /> : null}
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
