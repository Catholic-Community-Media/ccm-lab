import { canUse, TOOLS, type StaffFlags, type Tool, type ToolId } from './tools'

export type NavIcon = 'website' | 'radio' | 'news' | 'forms' | 'admin'
export type NavLink = { id: ToolId; label: string; href: string; sub: boolean }
export type NavSection = { label: string | null; icon: NavIcon | null; links: NavLink[] }

/** Five groups (Christopher, 2026-11-19: fewer groups, icons, colour). Sub-items (tool.sub) sit under the item before them. */
const SECTIONS: { label: string | null; icon: NavIcon | null; tools: ToolId[] }[] = [
  { label: null, icon: null, tools: ['home'] },
  { label: 'Website', icon: 'website', tools: ['pagePicker', 'menuPages', 'showPages', 'announcement', 'photos', 'photoGraphics', 'people', 'staffSections', 'staffPage'] },
  { label: 'Radio', icon: 'radio', tools: ['schedule', 'oneOffChanges', 'ewtnImport', 'shows'] },
  { label: 'News & events', icon: 'news', tools: ['newsStories', 'wire', 'newsFeeds', 'newsSections', 'eventsCalendar', 'eventSettings', 'localFeasts'] },
  { label: 'Forms, prayer & pledge', icon: 'forms', tools: ['forms', 'responses', 'prayer', 'prayerSettings', 'pledge'] },
  { label: 'Admin', icon: 'admin', tools: ['users', 'siteSettings', 'markets', 'labStatus', 'networks', 'episodes', 'rawPages', 'rawMenuLinks', 'rawSystemPages'] },
]

/** The whole sidebar for a role. Hiding is not security: every route stays reachable and access rules are unchanged. */
export function buildStaffNav(role: string | null | undefined, flags: StaffFlags = {}): NavSection[] {
  return SECTIONS.map((s) => ({
    label: s.label,
    icon: s.icon,
    links: s.tools.filter((id) => canUse(role, id, flags)).map((id) => {
      const t: Tool = TOOLS[id]
      return { id, label: t.label, href: t.href, sub: t.sub === true }
    }),
  })).filter((s) => s.links.length > 0)
}

/** Whether a sidebar link is the current screen (prefix match, so a record's edit page lights up its list). */
export function isNavLinkActive(link: Pick<NavLink, 'id' | 'href'>, pathname: string): boolean {
  const path = link.href.split('?')[0]
  if (path === '/admin') return pathname === '/admin'
  return pathname === path || pathname.startsWith(`${path}/`) || (link.id === 'responses' && pathname.startsWith('/admin/collections/form-submissions'))
}
