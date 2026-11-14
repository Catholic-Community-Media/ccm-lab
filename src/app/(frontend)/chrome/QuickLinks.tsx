import type { MenuItem } from '@/lib/site/publicMenu'
import { MenuLink } from './MenuLink'

/** Desktop strip above the main nav row (hidden below 900px; the phone sheet shows them as pills). */
export function QuickLinks({ items }: { items: MenuItem[] }) {
  if (items.length === 0) return null
  return (
    <nav aria-label="Quick links" className="quicklinks">
      <ul className="quicklinks__inner">
        {items.map((i, n) => (
          <li key={`${i.label}-${i.href}-${n}`}>
            <MenuLink item={i}>{i.label}</MenuLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
