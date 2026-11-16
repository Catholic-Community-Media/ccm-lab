'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { NavLink } from '@/lib/staff/nav'

export function StaffNavLink({ link }: { link: NavLink }) {
  const pathname = usePathname()
  const path = link.href.split('?')[0]
  const active = path === '/admin' ? pathname === '/admin' : pathname === path || pathname.startsWith(`${path}/`)
  return (
    <Link id={`nav-${link.id}`} href={link.href} prefetch={false} className={`nav__link ccm-nav__link${link.sub ? ' ccm-nav__link--sub' : ''}`} aria-current={active ? 'page' : undefined}>
      {active ? <span className="nav__link-indicator" /> : null}
      <span className="nav__link-label">{link.label}</span>
    </Link>
  )
}
