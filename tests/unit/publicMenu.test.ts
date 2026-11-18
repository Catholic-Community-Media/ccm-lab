import { describe, expect, it } from 'vitest'
import { buildPublicMenu, type RefInfo } from '@/lib/site/publicMenu'
import type { MenuTree } from '@/lib/site/menuTree'

const info: Record<string, RefInfo> = {
  'page:1': { label: 'Our Story', href: '/our-story', state: 'inMenu', external: false, newTab: false },
  'page:2': { label: 'Thank You', href: '/thank-you', state: 'hidden', external: false, newTab: false },
  'page:3': { label: 'Draft', href: '/draft', state: 'off', external: false, newTab: false },
  'system:5': { label: 'Shows', href: '/shows', state: 'inMenu', external: false, newTab: false },
  'system:6': { label: 'Wake Up!', href: '/shows/wake-up', state: 'inMenu', external: false, newTab: false },
  'system:7': { label: 'Watch', href: '/watch', state: 'inMenu', external: false, newTab: false },
  'link:9': { label: 'Mass Readings', href: 'https://bible.usccb.org/', state: 'inMenu', external: true, newTab: true },
}
const tree: MenuTree = {
  columns: [
    { id: 'a', label: 'About', page: null, loose: [{ kind: 'page', id: 1, children: [{ kind: 'page', id: 2 }] }, { kind: 'page', id: 3 }], groups: [{ id: 'g0', title: 'Empty', cards: [{ kind: 'page', id: 2 }] }] },
    { id: 's', label: 'Shows', page: { kind: 'system', id: 5 }, overviewLabel: 'All shows', loose: [], groups: [{ id: 'g1', title: 'Local', cards: [{ kind: 'system', id: 6 }] }] },
    { id: 'w', label: 'Watch', page: { kind: 'system', id: 7 }, loose: [], groups: [] },
    { id: 'x', label: 'Nothing', page: null, loose: [{ kind: 'page', id: 3 }], groups: [] },
  ],
  quickLinks: [{ kind: 'link', id: 9 }, { kind: 'page', id: 2 }],
  footer: [],
  give: { main: null, cards: [] },
}

describe('buildPublicMenu', () => {
  const m = buildPublicMenu(tree, (k) => info[k])
  it('menu-only, page+menu and page-only columns', () => {
    expect(m.columns.map((c) => [c.label, c.kind])).toEqual([['About', 'menu'], ['Shows', 'page+menu'], ['Watch', 'page']])
    expect(m.columns[1]).toMatchObject({ href: '/shows', overview: { label: 'All shows', href: '/shows' } })
  })
  it('only In-menu items; no children; empty groups dropped', () => {
    expect(m.columns[0].loose.map((i) => i.label)).toEqual(['Our Story'])
    expect(m.columns[0].groups).toEqual([])
    expect(m.columns[1].groups).toEqual([{ title: 'Local', items: [expect.objectContaining({ label: 'Wake Up!' })] }])
  })
  it('quick links skip hidden items', () => {
    expect(m.quickLinks.map((q) => q.label)).toEqual(['Mass Readings'])
  })
})

describe('public footer', () => {
  const withFooter: MenuTree = { ...tree, footer: [
    { id: 'f1', heading: 'About', cards: [{ kind: 'page', id: 1 }, { kind: 'page', id: 2 }, { kind: 'page', id: 3 }, { kind: 'page', id: 404 }] },
    { id: 'f2', heading: 'Nothing shown', cards: [{ kind: 'page', id: 3 }] },
    { id: 'f3', heading: 'Elsewhere', cards: [{ kind: 'link', id: 9 }] },
  ] }
  it('shows In menu and Hidden cards, drops Off and unknown cards, and leaves out empty columns', () => {
    expect(buildPublicMenu(withFooter, (k) => info[k]).footer).toEqual([
      { heading: 'About', items: [
        { label: 'Our Story', href: '/our-story', external: false, newTab: false },
        { label: 'Thank You', href: '/thank-you', external: false, newTab: false },
      ] },
      { heading: 'Elsewhere', items: [{ label: 'Mass Readings', href: 'https://bible.usccb.org/', external: true, newTab: true }] },
    ])
  })
  it('is empty for a tree without footer columns', () => {
    expect(buildPublicMenu(tree, (k) => info[k]).footer).toEqual([])
  })
})


describe('buildPublicMenu Give button', () => {
  it('Give target and other ways show In menu and Hidden cards, not Off ones', () => {
    const m = buildPublicMenu({ ...tree, give: { main: { kind: 'page', id: 2 }, cards: [{ kind: 'page', id: 1 }, { kind: 'page', id: 3 }, { kind: 'link', id: 9 }] } }, (k) => info[k])
    expect(m.give.main).toMatchObject({ label: 'Thank You', href: '/thank-you' })
    expect(m.give.items.map((i) => i.label)).toEqual(['Our Story', 'Mass Readings'])
  })
  it('is empty without one', () => {
    expect(buildPublicMenu(tree, (k) => info[k]).give).toEqual({ main: null, items: [] })
  })
})
