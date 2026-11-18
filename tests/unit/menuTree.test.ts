import { describe, expect, it } from 'vitest'
import { collectRefs, emptyTree, removeRef, validateMenuTree, type MenuTree } from '@/lib/site/menuTree'

const tree: MenuTree = {
  columns: [
    { id: 'c1', label: 'About', page: null, loose: [{ kind: 'page', id: 1, children: [{ kind: 'page', id: 2 }] }], groups: [] },
    { id: 'c2', label: 'Shows', page: { kind: 'system', id: 5 }, overviewLabel: 'All shows', loose: [], groups: [{ id: 'g1', title: 'Local', cards: [{ kind: 'system', id: 6 }] }] },
  ],
  quickLinks: [{ kind: 'link', id: 9 }],
  footer: [{ id: 'f1', heading: 'About', cards: [{ kind: 'page', id: 1 }, { kind: 'link', id: 9 }] }],
  give: { main: null, cards: [] },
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
    expect(collectRefs(tree).map((r) => `${r.kind}:${r.id}`).sort()).toEqual(['link:9', 'link:9', 'page:1', 'page:1', 'page:2', 'system:5', 'system:6'])
    const r = removeRef(tree, 'system:5')
    expect(r.columns[1].page).toBeNull()
    expect(collectRefs(removeRef(tree, 'page:1')).map((x) => `${x.kind}:${x.id}`)).not.toContain('page:2')
  })
  describe('size bounds and ids', () => {
    const pg = (id: number, children?: number) => ({ kind: 'page' as const, id, ...(children ? { children: Array.from({ length: children }, (_, i) => ({ kind: 'page' as const, id: id * 1000 + i })) } : {}) })
    const col = (n: number, extra: Partial<MenuTree['columns'][0]> = {}) => ({ id: `c${n}`, label: `C${n}`, page: null, loose: [], groups: [], ...extra })
    const err = (t: unknown, re: RegExp) => expect(validateMenuTree(t)).toMatchObject({ ok: false, error: expect.stringMatching(re) })
    it('limits columns, groups, cards, children and Quick Links', () => {
      expect(validateMenuTree({ columns: Array.from({ length: 12 }, (_, i) => col(i)), quickLinks: [] })).toMatchObject({ ok: true })
      err({ columns: Array.from({ length: 13 }, (_, i) => col(i)), quickLinks: [] }, /at most 12 columns/)
      const groups = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `g${i}`, title: 'G', cards: [] }))
      err({ columns: [col(1, { groups: groups(31) })], quickLinks: [] }, /at most 30 groups/)
      err({ columns: [col(1, { loose: Array.from({ length: 61 }, (_, i) => pg(i + 1)) })], quickLinks: [] }, /at most 60 cards/)
      err({ columns: [col(1, { loose: Array.from({ length: 30 }, (_, i) => pg(i + 1, 1)).concat(pg(99)) })], quickLinks: [] }, /at most 60 cards/)
      err({ columns: [col(1, { loose: [pg(1, 21)] })], quickLinks: [] }, /at most 20 child/)
      expect(validateMenuTree({ columns: [col(1, { loose: [pg(1, 20)] })], quickLinks: [] })).toMatchObject({ ok: true })
      err({ columns: [], quickLinks: Array.from({ length: 13 }, (_, i) => pg(i + 1)) }, /Quick Links can have at most 12/)
    })
    it('limits string lengths', () => {
      const long = 'x'.repeat(121)
      err({ columns: [col(1, { label: long })], quickLinks: [] }, /120 characters/)
      err({ columns: [col(1, { id: long })], quickLinks: [] }, /120 characters/)
      err({ columns: [col(1, { overviewLabel: long })], quickLinks: [] }, /120 characters/)
      err({ columns: [col(1, { groups: [{ id: 'g', title: long, cards: [] }] })], quickLinks: [] }, /120 characters/)
    })
    it('group ids are unique across the tree', () => {
      const g = { id: 'same', title: 'G', cards: [] }
      err({ columns: [col(1, { groups: [g] }), col(2, { groups: [g] })], quickLinks: [] }, /share the id "same"/)
    })
  })
})

describe('menu tree footer', () => {
  it('reads trees saved before the footer existed as an empty footer', () => {
    const { footer: _f, ...old } = tree
    expect(validateMenuTree(old)).toEqual({ ok: true, tree: { ...old, footer: [] } })
  })
  it('a card may be in the menu, Quick Links and the footer at once, but only once in the footer', () => {
    expect(validateMenuTree(tree)).toMatchObject({ ok: true })
    const t = structuredClone(tree); t.footer.push({ id: 'f2', heading: 'More', cards: [{ kind: 'page', id: 1 }] })
    expect(validateMenuTree(t)).toMatchObject({ ok: false, error: expect.stringMatching(/twice in the footer/) })
  })
  it('bounds the footer and refuses child pages and shared ids', () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => ({ kind: 'link' as const, id: 100 + i }))
    expect(validateMenuTree({ ...tree, footer: Array.from({ length: 5 }, (_, i) => ({ id: `f${i}`, heading: 'x', cards: [] })) })).toMatchObject({ ok: false, error: expect.stringMatching(/4 columns/) })
    expect(validateMenuTree({ ...tree, footer: [{ id: 'f1', heading: 'x', cards: many(13) }] })).toMatchObject({ ok: false, error: expect.stringMatching(/12 links/) })
    expect(validateMenuTree({ ...tree, footer: [{ id: 'f1', heading: 'x', cards: [{ kind: 'page', id: 1, children: [] }] }] })).toMatchObject({ ok: false })
    expect(validateMenuTree({ ...tree, footer: [{ id: 'c1', heading: 'x', cards: [] }] })).toMatchObject({ ok: false, error: expect.stringMatching(/id/) })
    expect(validateMenuTree({ ...tree, footer: [{ id: 'f1', heading: 'x' }] })).toMatchObject({ ok: false })
  })
  it('collects footer refs and removes a deleted card from the footer too', () => {
    expect(collectRefs(tree).filter((r) => r.kind === 'link' && r.id === 9)).toHaveLength(2)
    expect(removeRef(tree, 'link:9').footer[0].cards).toEqual([{ kind: 'page', id: 1 }])
  })
})

describe('menu tree Give button', () => {
  const base = { columns: [], quickLinks: [] }
  it('reads trees saved before the Give button existed as empty', () => {
    const r = validateMenuTree(base)
    expect(r.ok && r.tree.give).toEqual({ main: null, cards: [] })
    expect(emptyTree.give).toEqual({ main: null, cards: [] })
  })
  it('keeps the Give target and the other ways to give; a card may also be in the menu', () => {
    const give = { main: { kind: 'page', id: 1 }, cards: [{ kind: 'page', id: 2 }, { kind: 'link', id: 9 }] }
    const r = validateMenuTree({ columns: [{ id: 'c', label: 'C', page: null, loose: [{ kind: 'page', id: 2 }], groups: [] }], quickLinks: [], give })
    expect(r.ok && r.tree.give).toEqual(give)
  })
  it('refuses a card twice in the Give button, child pages, and too many cards', () => {
    const err = (give: unknown, re: RegExp) => expect(validateMenuTree({ ...base, give })).toMatchObject({ ok: false, error: expect.stringMatching(re) })
    err({ main: { kind: 'page', id: 1 }, cards: [{ kind: 'page', id: 1 }] }, /twice in the Give button/)
    err({ main: null, cards: [{ kind: 'page', id: 1, children: [{ kind: 'page', id: 2 }] }] }, /child pages/)
    err({ main: null, cards: Array.from({ length: 9 }, (_, i) => ({ kind: 'page', id: i })) }, /at most 8/)
    err({ main: 'x', cards: [] }, /Give button/)
  })
  it('collects Give refs and removes a deleted card from it', () => {
    const t = { columns: [], quickLinks: [], footer: [], give: { main: { kind: 'page' as const, id: 1 }, cards: [{ kind: 'page' as const, id: 2 }] } }
    expect(collectRefs(t).map((r) => r.id)).toEqual([1, 2])
    expect(removeRef(t, 'page:1').give).toEqual({ main: null, cards: [{ kind: 'page', id: 2 }] })
    expect(removeRef(t, 'page:2').give.cards).toEqual([])
  })
})
