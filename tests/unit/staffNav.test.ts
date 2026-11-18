import { describe, expect, it } from 'vitest'
import { buildStaffNav } from '@/lib/staff/nav'

const shape = (role: string | null) => buildStaffNav(role).map((s) => [s.label, s.links.map((l) => l.label)])

describe('buildStaffNav', () => {
  it('editors: Home, Website, Forms, Prayer, Events, Radio, Staff list — no Admin group, no raw lists', () => {
    expect(shape('editor')).toEqual([
      [null, ['Home']],
      ['Website', ['Page editor', 'Menu & pages', 'Show pages', 'Announcement bar', 'Photos & files']],
      ['Forms', ['Forms', 'Responses']],
      ['Prayer', ['Prayer intentions', 'Prayer settings']],
      ['Events', ['Calendar', 'Event submissions settings']],
      ['Radio', ['Schedule', 'Special programming', 'EWTN import', 'Shows']],
      ['Staff list', ['People', 'Sections', 'Staff page']],
    ])
  })
  it('admins additionally get the Admin group (Navigation and Site menu stay hidden for everyone)', () => {
    const admin = shape('admin')
    expect(admin.slice(0, 7)).toEqual(shape('editor'))
    expect(admin[7]).toEqual(['Admin', ['Users', 'Site settings', 'Radio markets', 'Lab status', 'Networks', 'Episodes', 'Pages', 'Menu links', 'System pages']])
    expect(JSON.stringify(admin)).not.toMatch(/Navigation|Site menu/)
  })
  it('events: Home, Photos & files and Events; volunteers: Home and Photos & files; nobody signed in: nothing', () => {
    expect(shape('events')).toEqual([[null, ['Home']], ['Website', ['Photos & files']], ['Events', ['Calendar', 'Event submissions settings']]])
    expect(shape('volunteer')).toEqual([[null, ['Home']], ['Website', ['Photos & files']]])
    expect(shape(null)).toEqual([])
  })
  it('schedule parts are indented under Schedule', () => {
    const radio = buildStaffNav('editor')[5].links
    expect(radio.filter((l) => l.sub).map((l) => l.label)).toEqual(['Special programming', 'EWTN import'])
  })
})
