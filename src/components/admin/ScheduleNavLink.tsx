import type { ServerProps } from 'payload'
import { hasRole } from '@/access/roles'

export function ScheduleNavLink({ user }: ServerProps) {
  if (!hasRole(user as never, 'admin', 'editor')) return null
  return <a href="/admin/schedule" className="nav__link">Schedule calendar</a>
}
