import { describe, expect, it } from 'vitest'
import {
  addColumn, addGroup, moveColumn, moveGroup, moveRef, removeColumn, removeGroup, removeQuick, renameColumn, renameGroup, revealsCard, addFooterColumn, moveFooterColumn, removeFooterCard, removeFooterColumn, renameFooterColumn, removeGiveCard, setColumnOverview, trayRefs,
} from '@/lib/site/boardOps'
import { validateMenuTree, type MenuTree } from '@/lib/site/menuTree'

const base = (): MenuTree => ({
  columns: [
    { id: 'a', label: 'About', page: null, loose: [{ kind: 'page', id: 1 }], groups: [{ id: 'g', title: 'More', cards: [{ kind: 'page', id: 2 }] }] },
    { id: 'b', label: 'Shows', page: null, loose: [], groups: [] },
  ],
  quickLinks: [{ kind: 'page', id: 1 }],
  footer: [], give: { main: null, cards: [] },
})
const valid = (t: MenuTree) => {
  const r = validateMenuTree(t)
  expect(r.ok, r.ok ? '' : r.error).toBe(true)
  return t
}

describe('board ops', () => {
  it('moves a card between columns and into a group', () => {
    const t = valid(moveRef(base(), { kind: 'page', id: 1 }, { area: 'column', columnId: 'b', zone: 'loose', index: 0 }))
    expect(t.columns[0].loose).toEqual([])
    expect(t.columns[1].loose).toEqual([{ kind: 'page', id: 1 }])
    expect(t.quickLinks).toEqual([{ kind: 'page', id: 1 }])
    const t2 = valid(moveRef(t, { kind: 'page', id: 1 }, { area: 'column', columnId: 'a', zone: { groupId: 'g' }, index: 0 }))
    expect(t2.columns[0].groups[0].cards.map((c) => c.id)).toEqual([1, 2])
  })
  it('makes a page the column page and nests a child', () => {
    let t = valid(moveRef(base(), { kind: 'page', id: 2 }, { area: 'column', columnId: 'a', zone: 'page', index: 0 }))
    expect(t.columns[0].page).toEqual({ kind: 'page', id: 2 })
    expect(t.columns[0].groups[0].cards).toEqual([])
    t = valid(moveRef(t, { kind: 'page', id: 3 }, { area: 'child', parentKey: 'page:1', index: 0 }))
    expect(t.columns[0].loose[0].children).toEqual([{ kind: 'page', id: 3 }])
  })
  it('tray: dropping there removes from columns; removed groups/columns release cards', () => {
    expect(moveRef(base(), { kind: 'page', id: 2 }, { area: 'tray' }).columns[0].groups[0].cards).toEqual([])
    expect(removeGroup(base(), 'a', 'g').columns[0].loose.map((c) => c.id)).toEqual([1, 2])
    expect(trayRefs(['page:1', 'page:2', 'page:9'], removeColumn(base(), 'a'))).toEqual(['page:1', 'page:2', 'page:9'])
    expect(addGroup(base(), 'b', 'Local').columns[1].groups[0]).toMatchObject({ title: 'Local', cards: [] })
  })
  it('inserts before the slot index even when reordering inside one list', () => {
    const t: MenuTree = { columns: [{ id: 'a', label: 'A', page: null, loose: [{ kind: 'page', id: 1 }, { kind: 'page', id: 2 }, { kind: 'page', id: 3 }], groups: [] }], quickLinks: [], footer: [], give: { main: null, cards: [] } }
    const at = (id: number, index: number) => moveRef(t, { kind: 'page', id }, { area: 'column', columnId: 'a', zone: 'loose', index }).columns[0].loose.map((c) => c.id)
    expect(at(1, 3)).toEqual([2, 3, 1])
    expect(at(3, 0)).toEqual([3, 1, 2])
    expect(at(2, 2)).toEqual([1, 2, 3])
  })
  it('keeps a moved page\'s children; a child-area move drops the mover\'s own children to the tray', () => {
    const t: MenuTree = { columns: [
      { id: 'a', label: 'A', page: null, loose: [{ kind: 'page', id: 1, children: [{ kind: 'page', id: 5 }] }, { kind: 'page', id: 2 }], groups: [] },
      { id: 'b', label: 'B', page: null, loose: [], groups: [] },
    ], quickLinks: [], footer: [], give: { main: null, cards: [] } }
    const moved = valid(moveRef(t, { kind: 'page', id: 1 }, { area: 'column', columnId: 'b', zone: 'loose', index: 0 }))
    expect(moved.columns[1].loose[0].children).toEqual([{ kind: 'page', id: 5 }])
    const nested = valid(moveRef(t, { kind: 'page', id: 1 }, { area: 'child', parentKey: 'page:2', index: 0 }))
    expect(nested.columns[0].loose).toEqual([{ kind: 'page', id: 2, children: [{ kind: 'page', id: 1 }] }])
    expect(trayRefs(['page:1', 'page:2', 'page:5'], nested)).toEqual(['page:5'])
    const out = valid(moveRef(t, { kind: 'page', id: 5 }, { area: 'column', columnId: 'b', zone: 'loose', index: 0 }))
    expect(out.columns[0].loose[0].children).toBeUndefined()
    // links can't become children; a page can't nest into itself
    expect(moveRef(t, { kind: 'link', id: 9 }, { area: 'child', parentKey: 'page:2', index: 0 })).toEqual(t)
    expect(moveRef(t, { kind: 'page', id: 2 }, { area: 'child', parentKey: 'page:2', index: 0 })).toEqual(t)
  })
  it('quick links: add, reorder, remove; the column page slot replaces (old page to tray)', () => {
    let t = valid(moveRef(base(), { kind: 'link', id: 4 }, { area: 'quick', index: 0 }))
    expect(t.quickLinks.map((r) => r.id)).toEqual([4, 1])
    t = valid(moveRef(t, { kind: 'page', id: 1 }, { area: 'quick', index: 0 }))
    expect(t.quickLinks.map((r) => r.id)).toEqual([1, 4])
    expect(removeQuick(t, 'page:1').quickLinks.map((r) => r.id)).toEqual([4])
    const p = valid(moveRef(moveRef(base(), { kind: 'page', id: 2 }, { area: 'column', columnId: 'a', zone: 'page', index: 0 }), { kind: 'page', id: 1 }, { area: 'column', columnId: 'a', zone: 'page', index: 0 }))
    expect(p.columns[0].page).toEqual({ kind: 'page', id: 1 })
    expect(trayRefs(['page:1', 'page:2'], p)).toEqual(['page:2'])
  })
  it('columns and groups: add, rename, overview, reorder', () => {
    let t = addColumn(base(), 'Watch')
    expect(t.columns.map((c) => c.label)).toEqual(['About', 'Shows', 'Watch'])
    const id = t.columns[2].id
    t = renameColumn(t, id, 'Listen')
    t = setColumnOverview(t, id, 'All of Listen')
    expect(t.columns[2]).toMatchObject({ label: 'Listen', overviewLabel: 'All of Listen' })
    t = valid(moveColumn(t, id, 0))
    expect(t.columns.map((c) => c.label)).toEqual(['Listen', 'About', 'Shows'])
    let g = addGroup(base(), 'a', 'Two')
    g = renameGroup(g, 'a', g.columns[0].groups[1].id, 'Second')
    g = valid(moveGroup(g, 'a', g.columns[0].groups[1].id, 0))
    expect(g.columns[0].groups.map((x) => x.title)).toEqual(['Second', 'More'])
    expect(removeColumn(base(), 'a').columns.map((c) => c.id)).toEqual(['b'])
  })
})

describe('revealsCard (Hidden cards placed into the menu turn In menu)', () => {
  const col = { area: 'column', columnId: 'b', zone: 'loose', index: 0 } as const
  it('true when a card comes from the tray into a column, group or column page', () => {
    expect(revealsCard(base(), 'system:7', col)).toBe(true)
    expect(revealsCard(base(), 'system:7', { area: 'column', columnId: 'a', zone: { groupId: 'g' }, index: 0 })).toBe(true)
    expect(revealsCard(base(), 'system:7', { area: 'column', columnId: 'a', zone: 'page', index: 0 })).toBe(true)
  })
  it('true for anything added to Quick Links, even from the board', () => {
    expect(revealsCard(base(), 'page:2', { area: 'quick', index: 0 })).toBe(true)
  })
  it('false when the card is already on the board, becomes a child, or goes to the tray', () => {
    expect(revealsCard(base(), 'page:2', col)).toBe(false)
    expect(revealsCard(base(), 'system:7', { area: 'child', parentKey: 'page:1', index: 0 })).toBe(false)
    expect(revealsCard(base(), 'page:2', { area: 'tray' })).toBe(false)
  })
})

describe('footer ops', () => {
  const withFooter = (): MenuTree => ({ ...base(), footer: [
    { id: 'f1', heading: 'Listen', cards: [{ kind: 'system', id: 7 }, { kind: 'page', id: 2 }] },
    { id: 'f2', heading: 'About', cards: [] },
  ] })
  const ids = (t: MenuTree, i: number) => t.footer[i].cards.map((c) => `${c.kind}:${c.id}`)
  it('dropping into the footer copies: the card stays in the menu', () => {
    const t = valid(moveRef(withFooter(), { kind: 'page', id: 1 }, { area: 'footer', columnId: 'f2', index: 0 }))
    expect(ids(t, 1)).toEqual(['page:1'])
    expect(t.columns[0].loose).toEqual([{ kind: 'page', id: 1 }])
    expect(t.quickLinks).toEqual([{ kind: 'page', id: 1 }])
  })
  it('reorders within a footer column and moves between footer columns without duplicating', () => {
    expect(ids(moveRef(withFooter(), { kind: 'page', id: 2 }, { area: 'footer', columnId: 'f1', index: 0 }), 0)).toEqual(['page:2', 'system:7'])
    const t = valid(moveRef(withFooter(), { kind: 'system', id: 7 }, { area: 'footer', columnId: 'f2', index: 0 }))
    expect(ids(t, 0)).toEqual(['page:2'])
    expect(ids(t, 1)).toEqual(['system:7'])
  })
  it('a card dragged from the footer into the menu keeps its footer copy', () => {
    const t = valid(moveRef(withFooter(), { kind: 'system', id: 7 }, { area: 'column', columnId: 'b', zone: 'loose', index: 0 }))
    expect(t.columns[1].loose).toEqual([{ kind: 'system', id: 7 }])
    expect(ids(t, 0)).toEqual(['system:7', 'page:2'])
  })
  it('a page with children lands in the footer without them', () => {
    const t0 = withFooter(); t0.columns[0].loose[0].children = [{ kind: 'page', id: 5 }]
    const t = valid(moveRef(t0, { kind: 'page', id: 1 }, { area: 'footer', columnId: 'f2', index: 0 }))
    expect(t.footer[1].cards).toEqual([{ kind: 'page', id: 1 }])
    expect(t.columns[0].loose[0].children).toEqual([{ kind: 'page', id: 5 }])
  })
  it('removes a card from the footer only', () => {
    const t = removeFooterCard(withFooter(), 'page:2')
    expect(ids(t, 0)).toEqual(['system:7'])
    expect(t.columns[0].groups[0].cards).toEqual([{ kind: 'page', id: 2 }])
  })
  it('adds (at most 4), renames, moves and removes footer columns', () => {
    let t = valid(addFooterColumn(withFooter(), 'Get involved'))
    expect(t.footer.map((f) => f.heading)).toEqual(['Listen', 'About', 'Get involved'])
    expect(new Set([...t.footer.map((f) => f.id), 'a', 'b', 'g']).size).toBe(6)
    t = addFooterColumn(t, 'Four')
    expect(addFooterColumn(t, 'Five')).toEqual(t)
    t = renameFooterColumn(t, 'f2', 'About us')
    t = moveFooterColumn(t, 'f2', -1)
    expect(t.footer.map((f) => f.heading)).toEqual(['About us', 'Listen', 'Get involved', 'Four'])
    expect(moveFooterColumn(t, 'f2', -1)).toEqual(t)
    t = removeFooterColumn(t, 'f1')
    expect(t.footer.map((f) => f.heading)).toEqual(['About us', 'Get involved', 'Four'])
  })
  it('the footer never reveals a card; a card only in the footer or Quick Links counts as coming from the tray', () => {
    expect(revealsCard(withFooter(), 'system:9', { area: 'footer', columnId: 'f1', index: 0 })).toBe(false)
    expect(revealsCard(withFooter(), 'system:7', { area: 'column', columnId: 'b', zone: 'loose', index: 0 })).toBe(true)
    expect(revealsCard(withFooter(), 'page:2', { area: 'column', columnId: 'b', zone: 'loose', index: 0 })).toBe(false)
  })
})


describe('Give button area', () => {
  it('Give target and other ways are copies: the menu keeps the card, and it sits once in the Give button', () => {
    let t = valid(moveRef(base(), { kind: 'page', id: 1 }, { area: 'giveMain' }))
    expect(t.give.main).toEqual({ kind: 'page', id: 1 })
    expect(t.columns[0].loose).toEqual([{ kind: 'page', id: 1 }])
    t = valid(moveRef(t, { kind: 'page', id: 2 }, { area: 'give', index: 0 }))
    t = valid(moveRef(t, { kind: 'page', id: 1 }, { area: 'give', index: 0 }))
    expect(t.give).toEqual({ main: null, cards: [{ kind: 'page', id: 1 }, { kind: 'page', id: 2 }] })
    t = valid(moveRef(t, { kind: 'page', id: 2 }, { area: 'giveMain' }))
    expect(t.give).toEqual({ main: { kind: 'page', id: 2 }, cards: [{ kind: 'page', id: 1 }] })
    t = valid(removeGiveCard(t, 'page:2'))
    expect(t.give).toEqual({ main: null, cards: [{ kind: 'page', id: 1 }] })
  })
  it('placing into the Give button never changes a card’s state', () => {
    expect(revealsCard(base(), 'page:9', { area: 'giveMain' })).toBe(false)
    expect(revealsCard(base(), 'page:9', { area: 'give', index: 0 })).toBe(false)
  })
})
