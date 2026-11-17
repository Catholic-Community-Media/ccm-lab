import type { ServerProps } from 'payload'
import { NavGroup } from '@payloadcms/ui'
import { buildStaffNav } from '@/lib/staff/nav'
import { fontVariables } from '@/styles/fonts'
import { StaffNavLink } from './StaffNavLink'
import './nav.css'

/** admin.components.beforeNavLinks: the whole sidebar, by role (spec §8). */
export function StaffNavLinks({ user }: ServerProps) {
  const sections = buildStaffNav((user as { role?: string | null } | null | undefined)?.role)
  return (
    <div className={`ccm-nav ${fontVariables}`}>
      {sections.map((s) =>
        s.label ? (
          <NavGroup key={s.label} label={s.label}>
            {s.links.map((l) => <StaffNavLink key={l.id} link={l} />)}
          </NavGroup>
        ) : (
          s.links.map((l) => <StaffNavLink key={l.id} link={l} />)
        ),
      )}
    </div>
  )
}
