import { describe, expect, it } from 'vitest'
import { collectRefs, emptyTree, removeRef, validateMenuTree, type MenuTree } from '@/lib/site/menuTree'

const tree: MenuTree = {
  columns: [
    { id: 'c1', label: 'About', page: null, loose: [{ kind: 'page', id: 1, children: [{ kind: 'page', id: 2 }] }], groups: [] },
    { id: 'c2', label: 'Shows', page: { kind: 'system', id: 5 }, overviewLabel: 'All shows', loose: [], groups: [{ id: 'g1', title: 'Local', cards: [{ kind: 'system', id: 6 }] }] },
  ],
  quickLinks: [{ kind: 'link', id: 9 }],
}

describe('menu tree', () => {
  it('validates good trees and rejects bad ones', () => {
    expect(validateMenuTree(tree)).toEqual({ ok: true, tree })
    expect(validateMenuTree(emptyTree)).toMatchObject({ ok: true })
    expect(validateMenuTree({ columns: [{ id: 'x' }] })).toMatchObject({ ok: false })
    expect(validateMenuTree({ ...tree, quickLinks: [{ kind: 'page', id: 1, children: [] }] })).toMatchObject({ ok: false, error: expect.stringMatching(/Quick Links/) })
  })
  it('rejects children on non-pages, grandchildren, and a ref used twice', () => {
    const t1 = structuredClone(tree); (t1.columns[1].groups[0].cards[0] as any).children = [{ kind: 'page', id: 3 }]
    expect(validateMenuTree(t1)).toMatchObject({ ok: false })
    const t2 = structuredClone(tree); t2.columns[0].loose[0].children![0].children = [{ kind: 'page', id: 4 }]
    expect(validateMenuTree(t2)).toMatchObject({ ok: false })
    const t3 = structuredClone(tree); t3.columns[1].loose.push({ kind: 'page', id: 1 })
    expect(validateMenuTree(t3)).toMatchObject({ ok: false, error: expect.stringMatching(/twice/) })
  })
  it('a ref may be in the menu and in Quick Links at once', () => {
    const t = structuredClone(tree); t.quickLinks.push({ kind: 'system', id: 6 })
    expect(validateMenuTree(t)).toMatchObject({ ok: true })
  })
  it('collects and removes refs everywhere', () => {
    expect(collectRefs(tree).map((r) => `${r.kind}:${r.id}`).sort()).toEqual(['link:9', 'page:1', 'page:2', 'system:5', 'system:6'])
    const r = removeRef(tree, 'system:5')
    expect(r.columns[1].page).toBeNull()
    expect(collectRefs(removeRef(tree, 'page:1')).map((x) => `${x.kind}:${x.id}`)).not.toContain('page:2')
  })
})
