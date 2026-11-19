'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { isNavLinkActive, type NavLink } from '@/lib/staff/nav'
import { NavGroupIcon } from './NavIcons'

export function StaffNavLink({ link }: { link: NavLink }) {
  const pathname = usePathname()
  const active = isNavLinkActive(link, pathname ?? '')
  const cls = `nav__link ccm-nav__link${link.sub ? ' ccm-nav__link--sub' : ''}${link.id === 'home' ? ' ccm-nav__link--home' : ''}`
  const inner = (
    <>
      {active ? <span className="nav__link-indicator" /> : null}
      {link.id === 'home' ? <NavGroupIcon name="home" /> : null}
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
