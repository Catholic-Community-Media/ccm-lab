'use client'

import { usePathname } from 'next/navigation'
import type { NavLink } from '@/lib/siteChromeModel'
import { ChromeLink } from './ChromeLink'

const isCurrent = (link: NavLink, path: string) =>
  !link.external && (link.href === '/' ? path === '/' : path === link.href || path.startsWith(`${link.href}/`))

export function PrimaryNav({ links }: { links: NavLink[] }) {
  const path = usePathname()
  return (
    <nav aria-label="Main" className="site-header__nav">
      <ul>
        {links.map((l) => (
          <li key={`${l.label}-${l.href}`}>
            <ChromeLink link={l} aria-current={isCurrent(l, path) ? 'page' : undefined} />
          </li>
        ))}
      </ul>
    </nav>
  )
}
