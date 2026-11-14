import type { ServerProps } from 'payload'
import Link from 'next/link'
import { hasRole } from '@/access/roles'

export function SiteNavLink({ user }: ServerProps) {
  if (!hasRole(user as never, 'admin', 'editor')) return null
  return <Link href="/admin/site" className="nav__link">Site</Link>
}
