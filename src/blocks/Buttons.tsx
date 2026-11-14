import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'

export type ButtonItem = { label?: string; href?: string; style?: 'primary' | 'secondary' }
const safeHref = (h?: string) => (h && /^(\/(?!\/)|https:\/\/|mailto:|tel:)/.test(h) ? h : null)

export function ButtonsBlock({ items = [], width }: { items?: ButtonItem[]; width?: Width }) {
  const shown = items.filter((i) => i.label && safeHref(i.href))
  if (!shown.length) return null
  return (
    <Block width={width} className="blk-buttons">
      {shown.map((i, n) => (
        <a key={n} className={`btn ${i.style === 'secondary' ? 'btn--secondary' : 'btn--primary'}`} href={safeHref(i.href)!}>{i.label}</a>
      ))}
    </Block>
  )
}
export { safeHref }
