import type { ServerProps } from 'payload'
import { buildStaffNav } from '@/lib/staff/nav'
import { fontVariables } from '@/styles/fonts'
import { StaffNavGroup } from './StaffNavGroup'
import { StaffNavLink } from './StaffNavLink'
import './nav.css'
// Loaded with the sidebar so it's on every admin screen (Payload has no per-field stylesheet hook).
import '../news/story-body.css'

/** admin.components.beforeNavLinks: the whole sidebar, by role (spec §8). Home, then five colour-coded groups that open and close. */
export function StaffNavLinks({ user }: ServerProps) {
  const u = user as { role?: string | null; pledgeAccess?: boolean | null } | null | undefined
  const sections = buildStaffNav(u?.role, { pledgeAccess: u?.pledgeAccess })
  return (
    <nav className={`ccm-nav ${fontVariables}`} aria-label="Staff tools">
      {sections.map((s) =>
        s.label && s.icon ? (
          <StaffNavGroup key={s.label} label={s.label} icon={s.icon} links={s.links}>
            {s.links.map((l) => <StaffNavLink key={l.id} link={l} />)}
          </StaffNavGroup>
        ) : (
          s.links.map((l) => <StaffNavLink key={l.id} link={l} />)
        ),
      )}
    </nav>
  )
}
