import { describe, expect, it } from 'vitest'
import { buildStaffNav } from '@/lib/staff/nav'

const shape = (role: string | null) => buildStaffNav(role).map((s) => [s.label, s.links.map((l) => l.label)])

describe('buildStaffNav', () => {
  it('editors: Home, Website, Forms, Prayer, Events, News, Radio, Staff list — no Admin group, no raw lists', () => {
    expect(shape('editor')).toEqual([
      [null, ['Home']],
      ['Website', ['Page editor', 'Menu & pages', 'Show pages', 'Announcement bar', 'Photos & files']],
      ['Forms', ['Forms', 'Responses']],
      ['Prayer', ['Prayer intentions', 'Prayer settings']],
      ['Events', ['Calendar', 'Event submissions settings']],
      ['News', ['News stories', 'Wire']],
      ['Radio', ['Schedule', 'Special programming', 'EWTN import', 'Shows']],
      ['Staff list', ['People', 'Sections', 'Staff page']],
    ])
  })
  it('admins additionally get the Admin group (Navigation and Site menu stay hidden for everyone)', () => {
    const admin = shape('admin')
    const editor = shape('editor')
    expect(admin[5]).toEqual(['News', ['News stories', 'Wire', 'News feeds', 'News sections']])
    expect([...admin.slice(0, 5), ...admin.slice(6, 8)]).toEqual([...editor.slice(0, 5), ...editor.slice(6)])
    expect(admin[8]).toEqual(['Admin', ['Users', 'Site settings', 'Radio markets', 'Lab status', 'Networks', 'Episodes', 'Pages', 'Menu links', 'System pages']])
    expect(JSON.stringify(admin)).not.toMatch(/Navigation|Site menu/)
  })
  it('events: Home, Photos & files and Events; volunteers: Home and Photos & files; nobody signed in: nothing', () => {
    expect(shape('events')).toEqual([[null, ['Home']], ['Website', ['Photos & files']], ['Events', ['Calendar', 'Event submissions settings']], ['News', ['News stories', 'Wire']]])
    expect(shape('contributor')).toEqual([[null, ['Home']], ['Website', ['Photos & files']], ['Events', ['Calendar']], ['News', ['News stories', 'Wire']]])
    expect(shape('volunteer')).toEqual([[null, ['Home']], ['Website', ['Photos & files']]])
    expect(shape(null)).toEqual([])
  })
  it('schedule parts are indented under Schedule', () => {
    const radio = buildStaffNav('editor')[6].links
    expect(radio.filter((l) => l.sub).map((l) => l.label)).toEqual(['Special programming', 'EWTN import'])
    expect(buildStaffNav('admin')[5].links.filter((l) => l.sub).map((l) => l.label)).toEqual(['News sections'])
  })
})
