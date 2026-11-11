import type { ServerProps } from 'payload'
import Link from 'next/link'
import { hasRole } from '@/access/roles'

export function ScheduleNavLink({ user }: ServerProps) {
  if (!hasRole(user as never, 'admin', 'editor')) return null
  return <Link href="/admin/schedule" className="nav__link">Schedule calendar</Link>
}
