'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { NavLink } from '@/lib/staff/nav'

export function StaffNavLink({ link }: { link: NavLink }) {
  const pathname = usePathname()
  const path = link.href.split('?')[0]
  const active = path === '/admin' ? pathname === '/admin' : pathname === path || pathname.startsWith(`${path}/`) || (link.id === 'responses' && pathname.startsWith('/admin/collections/form-submissions'))
  const cls = `nav__link ccm-nav__link${link.sub ? ' ccm-nav__link--sub' : ''}`
  const inner = (
    <>
      {active ? <span className="nav__link-indicator" /> : null}
      <span className="nav__link-label">{link.label}</span>
    </>
  )
  // The full-screen editor needs a full page load (Puck and body:has(.pe) are global), like every other entry to it.
  if (link.href.startsWith('/admin/page-editor')) {
    return (
      // eslint-disable-next-line @next/next/no-html-link-for-pages
      <a id={`nav-${link.id}`} href={link.href} className={cls} aria-current={active ? 'page' : undefined}>{inner}</a>
    )
  }
  return (
    <Link id={`nav-${link.id}`} href={link.href} prefetch={false} className={cls} aria-current={active ? 'page' : undefined}>{inner}</Link>
  )
}
