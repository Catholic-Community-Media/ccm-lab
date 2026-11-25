import { hasRole, type Role } from '@/access/roles'
import { SPECIAL } from '@/lib/schedule/labels'

export type Tool = { label: string; hint: string; href: string; roles: readonly Role[]; sub?: boolean; flag?: 'pledgeAccess' }
/** Per-person switches that add a tool on top of the role (Pledge drive access, 2026-11-23). */
export type StaffFlags = { pledgeAccess?: boolean | null }
const STAFF: readonly Role[] = ['admin', 'editor', 'events', 'contributor', 'volunteer']
const EDITORS: readonly Role[] = ['admin', 'editor']
const ADMINS: readonly Role[] = ['admin']
const EVENTS: readonly Role[] = ['admin', 'editor', 'events']
const WRITERS: readonly Role[] = ['admin', 'editor', 'events', 'contributor']

/** The Announcement bar form (Plan 18; the global's own admin screen). */
export const ANNOUNCEMENT_HREF = '/admin/globals/announcement'

/** Every tool's one name (spec §3), its hint and where it lives. Home tiles and the sidebar both read this. */
export const TOOLS = {
  home: { label: 'Home', hint: '', href: '/admin', roles: STAFF },
  pagePicker: { label: 'Page editor', hint: 'Change what’s on a page', href: '/admin/pages-picker', roles: EDITORS },
  menuPages: { label: 'Menu & pages', hint: 'Add pages, put them in the menu, hide or show them', href: '/admin/site', roles: EDITORS },
  showPages: { label: 'Show pages', hint: 'Add photos, videos or buttons to a show’s page', href: '/admin/show-pages', roles: EDITORS },
  announcement: { label: 'Announcement bar', hint: 'A notice under the header on every page', href: ANNOUNCEMENT_HREF, roles: EDITORS },
  photos: { label: 'Photos & files', hint: 'Images and PDFs used on the site', href: '/admin/collections/media', roles: STAFF },
  photoGraphics: { label: 'Photo graphics', hint: 'Tags, credits, logo and fallback photo for news photos', href: '/admin/globals/photoGraphics', roles: ADMINS, sub: true },
  forms: { label: 'Forms', hint: 'Build forms and choose who gets them', href: '/admin/collections/forms', roles: EDITORS },
  responses: { label: 'Form responses', hint: 'Everything people have sent through the forms', href: '/admin/forms/responses', roles: EDITORS },
  prayer: { label: 'Prayer intentions', hint: 'Approve names, print or email the list', href: '/admin/prayer', roles: EDITORS },
  prayerSettings: { label: 'Prayer settings', hint: 'Who gets prayer emails, and when', href: '/admin/globals/prayerSettings', roles: EDITORS, sub: true },
  pledge: { label: 'Pledge drive', hint: 'Go live, update the thermometer, approve shout-outs', href: '/admin/pledge', roles: EDITORS, flag: 'pledgeAccess' },
  eventsCalendar: { label: 'Events calendar', hint: 'Community and CCM events — drag to move', href: '/admin/events', roles: WRITERS },
  eventSettings: { label: 'Event submissions settings', hint: 'Who gets the Submit an event emails', href: '/admin/globals/eventSettings', roles: EVENTS, sub: true },
  localFeasts: { label: 'Local feasts', hint: 'Province and diocese feasts on Today in the Church', href: '/admin/collections/localObservances', roles: EDITORS },
  newsStories: { label: 'News stories', hint: 'Write and publish CCM news', href: '/admin/collections/newsStories', roles: WRITERS },
  wire: { label: 'Wire', hint: 'Every story coming in from the news feeds', href: '/admin/wire', roles: WRITERS },
  newsFeeds: { label: 'News feeds', hint: 'Sources and sections for News', href: '/admin/collections/newsFeeds', roles: ADMINS, sub: true },
  newsSections: { label: 'News sections', hint: 'The rows of the News page', href: '/admin/collections/newsSections', roles: ADMINS, sub: true },
  schedule: { label: 'Schedule', hint: SPECIAL.scheduleHint, href: '/admin/schedule', roles: EDITORS },
  oneOffChanges: { label: SPECIAL.plural, hint: 'Specials, games, Best ofs', href: '/admin/collections/scheduleOverrides', roles: EDITORS, sub: true },
  ewtnImport: { label: 'EWTN import', hint: 'The nightly EWTN schedule import', href: '/admin/globals/ewtnSchedule', roles: EDITORS, sub: true },
  shows: { label: 'Shows', hint: 'Show records: feed, artwork, aliases', href: '/admin/collections/shows', roles: EDITORS },
  people: { label: 'Staff list', hint: 'Who’s on staff', href: '/admin/collections/staff', roles: EDITORS },
  staffSections: { label: 'Staff sections', hint: 'How staff are grouped', href: '/admin/collections/staffSections', roles: EDITORS, sub: true },
  staffPage: { label: 'Staff page heading', hint: 'The heading of the Our Staff page', href: '/admin/globals/staffPage', roles: EDITORS, sub: true },
  users: { label: 'Users', hint: 'Staff accounts and roles', href: '/admin/collections/users', roles: ADMINS },
  siteSettings: { label: 'Site settings', hint: 'Footer, contact details, quick actions', href: '/admin/globals/siteSettings', roles: ADMINS },
  markets: { label: 'Radio markets & streams', hint: 'Streams, frequencies and overflowFM', href: '/admin/globals/markets', roles: ADMINS },
  labStatus: { label: 'Lab status', hint: 'Lab message and heartbeat', href: '/admin/globals/labStatus', roles: ADMINS },
  networks: { label: 'Networks', hint: 'Who produces national programs', href: '/admin/collections/networks', roles: ADMINS },
  episodes: { label: 'Episodes', hint: 'Imported from show feeds', href: '/admin/collections/episodes', roles: ADMINS },
  rawPages: { label: 'Pages', hint: 'Raw list (staff use Menu & pages)', href: '/admin/collections/pages', roles: ADMINS },
  rawMenuLinks: { label: 'Menu links', hint: 'Raw list', href: '/admin/collections/menuLinks', roles: ADMINS },
  rawSystemPages: { label: 'System pages', hint: 'Raw list', href: '/admin/collections/systemPages', roles: ADMINS },
} as const satisfies Record<string, Tool>
export type ToolId = keyof typeof TOOLS

export const ADMIN_TOOL_IDS: readonly ToolId[] = ['users', 'siteSettings', 'markets', 'labStatus', 'networks', 'episodes', 'rawPages', 'rawMenuLinks', 'rawSystemPages']

export const canUse = (role: string | null | undefined, id: ToolId, flags: StaffFlags = {}): boolean => {
  const t: Tool = TOOLS[id]
  return hasRole({ role }, ...t.roles) || (!!t.flag && flags[t.flag] === true)
}

export type Tile = { id: ToolId; label: string; hint: string; href: string; badge?: string }
export type HomeTiles = { primary: Tile | null; main: Tile[]; small: Tile[]; admin: Tile[] }

/** Home's tiles for a role (tiles it can't use are left out), with live hints. */
export function homeTiles(role: string | null | undefined, hints: { announcementOn: boolean; changesThisWeek: number }, flags: StaffFlags = {}): HomeTiles {
  const tile = (id: ToolId, extra: Partial<Tile> = {}): Tile | null =>
    canUse(role, id, flags) ? { id, label: TOOLS[id].label, hint: TOOLS[id].hint, href: TOOLS[id].href, ...extra } : null
  const keep = (ts: (Tile | null)[]) => ts.filter((t): t is Tile => t !== null)
  const n = hints.changesThisWeek
  return {
    primary: tile('pagePicker', { label: 'Change a page →', hint: 'Find a page and change what’s on it' }),
    main: keep([
      tile('schedule', { badge: n === 0 ? 'No special programs this week' : n === 1 ? '1 special program this week' : `${n} special programs this week` }),
      tile('menuPages'),
      tile('showPages'),
      tile('announcement', { badge: hints.announcementOn ? 'On' : 'Off' }),
      tile('eventsCalendar', { label: 'Events calendar' }),
      tile('newsStories'),
      tile('pledge'),
    ]),
    small: keep([tile('people', { label: 'Staff list', hint: 'Who’s on staff and how they’re grouped' }), tile('photos')]),
    admin: keep(ADMIN_TOOL_IDS.map((id) => tile(id))),
  }
}
