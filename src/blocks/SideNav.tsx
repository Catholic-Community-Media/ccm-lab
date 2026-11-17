import Link from 'next/link'
import type { SideNav } from '@/lib/site/sideNav'
import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'

export function SideNavBlock({ nav, width, editing }: { nav?: SideNav | null; width?: Width; editing?: boolean }) {
  if (!nav) return editing ? <Block width={width}><p className="blk-placeholder">Links to this page’s parent and child pages appear here on the live page.</p></Block> : null
  const all = [...(nav.parent ? [nav.parent] : []), ...nav.items]
  return (
    <Block width={width} className="blk-sidenav">
      <nav aria-label="In this section">
        <ul>
          {all.map((i, n) => (
            <li key={i.href} className={n === 0 && nav.parent ? 'blk-sidenav__parent' : undefined}>
              <Link href={i.href} aria-current={i.current ? 'page' : undefined}>{i.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </Block>
  )
}
