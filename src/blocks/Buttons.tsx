import type { Width } from '@/lib/blocks/schema'
import { safeHref } from '@/lib/blocks/links'
import { blockWarning } from '@/lib/blocks/warnings'
import { Block } from './Block'
import { Warning } from './Warning'

export type ButtonItem = { label?: string; href?: string; style?: 'primary' | 'secondary' }

export function ButtonsBlock({ items = [], width, editing }: { items?: ButtonItem[]; width?: Width; editing?: boolean }) {
  const shown = items.filter((i) => i.label && safeHref(i.href))
  const warning = editing ? blockWarning('Buttons', { items }) : null
  if (!shown.length) return warning ? <Block width={width}><Warning text={warning} /></Block> : null
  return (
    <Block width={width} className="blk-buttons">
      {warning ? <Warning text={warning} /> : null}
      {shown.map((i, n) => (
        <a key={n} className={`btn ${i.style === 'secondary' ? 'btn--secondary' : 'btn--primary'}`} href={safeHref(i.href)!}>{i.label}</a>
      ))}
    </Block>
  )
}
