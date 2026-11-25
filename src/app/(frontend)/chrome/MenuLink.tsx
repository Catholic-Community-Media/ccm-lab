import Link from 'next/link'
import type { ReactNode } from 'react'
import { Icon } from '@/components/icons'
import type { MenuItem } from '@/lib/site/publicMenu'

export const isCurrentPath = (href: string, external: boolean, path: string) =>
  !external && (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`))

type Props = {
  item: Pick<MenuItem, 'href' | 'external' | 'newTab'>
  className?: string
  children: ReactNode
  current?: boolean
  onClick?: () => void
}

/** Internal links use next/link (the persistent player survives navigation); new-tab links open safely; off-site links get the outbound icon. */
export function MenuLink({ item, className, children, current, onClick }: Props) {
  if (item.external || item.newTab) {
    return (
      <a
        href={item.href}
        className={className}
        onClick={onClick}
        {...(item.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {children}
        {item.external ? <Icon name="popout" className="icon ext-icon" /> : null}
        {item.newTab ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
      </a>
    )
  }
  return (
    <Link href={item.href} className={className} onClick={onClick} aria-current={current ? 'page' : undefined}>
      {children}
    </Link>
  )
}
