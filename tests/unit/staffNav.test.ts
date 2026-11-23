import { describe, expect, it } from 'vitest'
import { buildStaffNav, isNavLinkActive } from '@/lib/staff/nav'

const shape = (role: string | null) => buildStaffNav(role).map((s) => [s.label, s.links.map((l) => (l.sub ? `  ${l.label}` : l.label))])

describe('buildStaffNav', () => {
  it('editors: Home and four groups with icons — no Admin group, no raw lists', () => {
    expect(shape('editor')).toEqual([
      [null, ['Home']],
      ['Website', ['Page editor', 'Menu & pages', 'Show pages', 'Announcement bar', 'Photos & files', 'Staff list', '  Staff sections', '  Staff page heading']],
      ['Radio', ['Schedule', '  Special programming', '  EWTN import', 'Shows']],
      ['News & events', ['News stories', 'Wire', 'Events calendar', '  Event submissions settings', 'Local feasts']],
      ['Forms, prayer & pledge', ['Forms', 'Form responses', 'Prayer intentions', '  Prayer settings', 'Pledge drive']],
    ])
    expect(buildStaffNav('editor').map((s) => s.icon)).toEqual([null, 'website', 'radio', 'news', 'forms'])
  })
  it('admins also get news feeds/sections and the Admin group (Navigation and Site menu stay hidden for everyone)', () => {
    const admin = shape('admin')
    expect(admin[3]).toEqual(['News & events', ['News stories', 'Wire', '  News feeds', '  News sections', 'Events calendar', '  Event submissions settings', 'Local feasts']])
    expect(admin[5]).toEqual(['Admin', ['Users', 'Site settings', 'Radio markets & streams', 'Lab status', 'Networks', 'Episodes', 'Pages', 'Menu links', 'System pages']])
    expect(JSON.stringify(admin)).not.toMatch(/Navigation|Site menu/)
  })
  it('events, contributors, volunteers, nobody', () => {
    expect(shape('events')).toEqual([[null, ['Home']], ['Website', ['Photos & files']], ['News & events', ['News stories', 'Wire', 'Events calendar', '  Event submissions settings']]])
    expect(shape('contributor')).toEqual([[null, ['Home']], ['Website', ['Photos & files']], ['News & events', ['News stories', 'Wire', 'Events calendar']]])
    expect(shape('volunteer')).toEqual([[null, ['Home']], ['Website', ['Photos & files']]])
    expect(shape(null)).toEqual([])
  })
  it('knows the current screen, including a record inside a list', () => {
    expect(isNavLinkActive({ id: 'home', href: '/admin' }, '/admin')).toBe(true)
    expect(isNavLinkActive({ id: 'home', href: '/admin' }, '/admin/wire')).toBe(false)
    expect(isNavLinkActive({ id: 'newsStories', href: '/admin/collections/newsStories' }, '/admin/collections/newsStories/4')).toBe(true)
    expect(isNavLinkActive({ id: 'responses', href: '/admin/forms/responses' }, '/admin/collections/form-submissions/9')).toBe(true)
  })
})
