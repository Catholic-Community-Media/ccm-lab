import { describe, expect, it } from 'vitest'
import { buildPickerGroups, filterPicker } from '@/lib/staff/picker'
import type { PageStatus } from '@/lib/staff/pageStatus'
import type { MenuTree } from '@/lib/site/menuTree'

const NOW = Date.parse('2026-11-16T18:00:00.000Z')
const p = (id: number, name: string, extra: Partial<PageStatus> = {}): PageStatus => ({ id, name, url: name.toLowerCase().replace(/\s+/g, '-'), state: 'inMenu', published: true, draftChanges: false, updatedAt: '2026-11-16T15:00:00.000Z', ...extra })
const tree: MenuTree = {
  columns: [
    { id: 'c1', label: 'About', page: { kind: 'page', id: 1 }, loose: [{ kind: 'page', id: 2, children: [{ kind: 'page', id: 3 }, { kind: 'link', id: 9 }] }, { kind: 'link', id: 8 }], groups: [{ id: 'g1', title: 'More', cards: [{ kind: 'system', id: 4 }, { kind: 'page', id: 4 }] }] },
    { id: 'c2', label: 'Empty column', page: null, loose: [{ kind: 'link', id: 7 }], groups: [] },
  ],
  quickLinks: [{ kind: 'page', id: 7 }],
  footer: [{ id: 'f1', heading: 'Legal', cards: [{ kind: 'page', id: 5 }, { kind: 'page', id: 1 }] }],
  give: { main: null, cards: [] },
}
const pages = [p(1, 'About Us'), p(2, 'Our Story', { draftChanges: true }), p(3, 'History'), p(4, 'Board'), p(5, 'Terms', { state: 'hidden' }), p(6, 'Draft idea', { state: 'off' }), p(7, 'Give')]

describe('buildPickerGroups', () => {
  const groups = buildPickerGroups({
    tree, pages, shows: [{ id: 21, name: 'Wake Up!', slug: 'wake-up' }, { id: 20, name: 'Called', slug: 'called' }],
    announcementOn: true, edits: new Map([['page:2', { at: '2026-11-16T17:00:00.000Z', by: 'Andy' }]]), now: NOW,
  })
  it('groups: menu columns in board order, Quick Links, Footer, Not in the menu, Show pages, Announcement bar', () => {
    expect(groups.map((g) => g.title)).toEqual(['About', 'Quick Links', 'Footer', 'Not in the menu', 'Show pages', 'Announcement bar'])
  })
  it('lists pages only, children indented under their parent, each page once', () => {
    expect(groups[0].rows.map((r) => [r.title, r.indent])).toEqual([['About Us', false], ['Our Story', false], ['History', true], ['Board', false]])
    expect(groups[2].rows.map((r) => r.title)).toEqual(['Terms']) // About Us is already in its column
    expect(groups[3].rows.map((r) => r.title)).toEqual(['Draft idea'])
  })
  it('rows carry address, status chip, last edit and the editor link', () => {
    const story = groups[0].rows[1]
    expect(story).toMatchObject({ address: '/our-story', chip: { label: 'Live · draft changes', tone: 'draft' }, edited: 'edited 1 h ago by Andy', href: '/admin/page-editor?page=2&from=picker' })
    expect(groups[0].rows[0].edited).toBe('edited 3 h ago')
    expect(groups[4].rows.map((r) => [r.title, r.href])).toEqual([['Called', '/admin/page-editor?show=20&from=picker'], ['Wake Up!', '/admin/page-editor?show=21&from=picker']])
    expect(groups[5].rows[0]).toMatchObject({ title: 'Announcement bar', chip: { label: 'On', tone: 'live' }, href: '/admin/globals/announcement', address: 'Under the header on every page' })
  })
  it('filters by name or address as you type, dropping empty groups', () => {
    expect(filterPicker(groups, '').length).toBe(groups.length)
    const hits = filterPicker(groups, 'OUR ST') // not "story": History would match too
    expect(hits.map((g) => [g.title, g.rows.map((r) => r.title)])).toEqual([['About', ['Our Story']]])
    expect(filterPicker(groups, '/wake-up').map((g) => g.title)).toEqual(['Show pages'])
    expect(filterPicker(groups, 'zzz')).toEqual([])
  })
})
