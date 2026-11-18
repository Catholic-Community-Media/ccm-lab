import { describe, expect, it } from 'vitest'
import { buildSideNav } from '@/lib/site/sideNav'
import type { MenuTree } from '@/lib/site/menuTree'
import type { RefInfo } from '@/lib/site/publicMenu'

const info: Record<string, RefInfo> = {
  'page:1': { label: 'About Us', href: '/about', state: 'inMenu', external: false, newTab: false },
  'page:2': { label: 'History', href: '/history', state: 'inMenu', external: false, newTab: false },
  'page:3': { label: 'Thank You', href: '/thank-you', state: 'hidden', external: false, newTab: false },
  'page:4': { label: 'Mission', href: '/mission', state: 'inMenu', external: false, newTab: false },
  'page:9': { label: 'Lonely', href: '/lonely', state: 'inMenu', external: false, newTab: false },
}
const tree: MenuTree = {
  columns: [{ id: 'a', label: 'About', page: null, loose: [{ kind: 'page', id: 1, children: [{ kind: 'page', id: 2 }, { kind: 'page', id: 3 }, { kind: 'page', id: 4 }] }, { kind: 'page', id: 9 }], groups: [] }],
  quickLinks: [], footer: [], give: { main: null, cards: [] },
}
const nav = (key: string) => buildSideNav(tree, (k) => info[k], key)

describe('buildSideNav', () => {
  it('a parent page lists itself and its children; Hidden children are left out', () => {
    expect(nav('page:1')).toEqual({
      parent: { label: 'About Us', href: '/about', current: true },
      items: [{ label: 'History', href: '/history', current: false }, { label: 'Mission', href: '/mission', current: false }],
    })
  })
  it('a child page lists its parent and siblings, marking itself current', () => {
    expect(nav('page:2')?.items.find((i) => i.current)?.label).toBe('History')
    expect(nav('page:2')?.parent?.label).toBe('About Us')
  })
  it('a Hidden child page still gets the navigation, with its parent', () => {
    expect(nav('page:3')?.parent?.label).toBe('About Us')
  })
  it('a page without parent or children has no side navigation', () => {
    expect(nav('page:9')).toBeNull()
    expect(nav('page:404')).toBeNull()
  })
})
