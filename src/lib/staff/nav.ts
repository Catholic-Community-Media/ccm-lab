import { canUse, TOOLS, type Tool, type ToolId } from './tools'

export type NavLink = { id: ToolId; label: string; href: string; sub: boolean }
export type NavSection = { label: string | null; links: NavLink[] }

const SECTIONS: { label: string | null; tools: ToolId[] }[] = [
  { label: null, tools: ['home'] },
  { label: 'Website', tools: ['pagePicker', 'menuPages', 'showPages', 'announcement', 'photos'] },
  { label: 'Forms', tools: ['forms', 'responses'] },
  { label: 'Prayer', tools: ['prayer', 'prayerSettings'] },
  { label: 'Events', tools: ['eventsCalendar', 'eventSettings'] },
  { label: 'News', tools: ['newsStories', 'wire', 'newsFeeds', 'newsSections'] },
  { label: 'Radio', tools: ['schedule', 'oneOffChanges', 'ewtnImport', 'shows'] },
  { label: 'Staff list', tools: ['people', 'staffSections', 'staffPage'] },
  { label: 'Admin', tools: ['users', 'siteSettings', 'markets', 'labStatus', 'networks', 'episodes', 'rawPages', 'rawMenuLinks', 'rawSystemPages'] },
]

/** The whole sidebar for a role. Hiding is not security: every route stays reachable and access rules are unchanged. */
export function buildStaffNav(role: string | null | undefined): NavSection[] {
  return SECTIONS.map((s) => ({
    label: s.label,
    links: s.tools.filter((id) => canUse(role, id)).map((id) => {
      const t: Tool = TOOLS[id]
      return { id, label: t.label, href: t.href, sub: t.sub === true }
    }),
  })).filter((s) => s.links.length > 0)
}
