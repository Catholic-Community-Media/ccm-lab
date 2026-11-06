import Link from 'next/link'
import type { ReactNode } from 'react'
import type { NavLink } from '@/lib/siteChromeModel'

type Props = {
  link: NavLink
  className?: string
  children?: ReactNode
  onClick?: () => void
  'aria-current'?: 'page'
}

/** Internal links use next/link so the persistent player survives navigation; external ones open in a new tab. */
export function ChromeLink({ link, className, children, onClick, ...rest }: Props) {
  return link.external ? (
    <a href={link.href} className={className} target="_blank" rel="noopener noreferrer" onClick={onClick}>
      {children ?? link.label}
    </a>
  ) : (
    <Link href={link.href} className={className} onClick={onClick} aria-current={rest['aria-current']}>
      {children ?? link.label}
    </Link>
  )
}
