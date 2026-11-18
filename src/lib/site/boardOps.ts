import { collectRefs, emptyTree, refKey, type CardRef, type Column, type FooterColumn, type Group, type MenuTree } from './menuTree'

/** Where a card can be dropped. `index` means "insert before the item currently at this index" (end of the list if past it). */
export type Place =
  | { area: 'column'; columnId: string; zone: 'page' | 'loose' | { groupId: string }; index: number }
  | { area: 'child'; parentKey: string; index: number }
  | { area: 'quick'; index: number }
  | { area: 'footer'; columnId: string; index: number }
  | { area: 'giveMain' }
  | { area: 'give'; index: number }
  | { area: 'tray' }

const clone = (t: MenuTree): MenuTree => structuredClone(t)

function newId(prefix: string, taken: Set<string>): string {
  let id: string
  do id = `${prefix}-${Math.random().toString(36).slice(2, 8)}`
  while (taken.has(id))
  return id
}
const allIds = (t: MenuTree) => new Set([...t.columns.flatMap((c) => [c.id, ...c.groups.map((g) => g.id)]), ...t.footer.map((f) => f.id)])

function topLevelLists(c: Column): CardRef[][] {
  return [c.loose, ...c.groups.map((g) => g.cards)]
}

function findInColumns(t: MenuTree, key: string): CardRef | undefined {
  for (const c of t.columns) {
    if (c.page && refKey(c.page) === key) return c.page
    for (const list of topLevelLists(c)) {
      for (const r of list) {
        if (refKey(r) === key) return r
        const kid = r.children?.find((k) => refKey(k) === key)
        if (kid) return kid
      }
    }
  }
  return undefined
}

function findTopLevelPage(t: MenuTree, key: string): CardRef | undefined {
  for (const c of t.columns) for (const list of topLevelLists(c)) for (const r of list) if (refKey(r) === key && r.kind === 'page') return r
  return undefined
}

/** Removes a key from the columns only (Quick Links untouched); mutates. */
function stripFromColumns(t: MenuTree, key: string): void {
  const strip = (list: CardRef[]) => {
    const out = list.filter((r) => refKey(r) !== key)
    for (const r of out) {
      if (r.children) {
        r.children = r.children.filter((k) => refKey(k) !== key)
        if (!r.children.length) delete r.children
      }
    }
    return out
  }
  for (const c of t.columns) {
    if (c.page && refKey(c.page) === key) c.page = null
    c.loose = strip(c.loose)
    for (const g of c.groups) g.cards = strip(g.cards)
  }
}

function listFor(t: MenuTree, to: Place): CardRef[] | null {
  if (to.area === 'quick') return t.quickLinks
  if (to.area === 'give') return t.give.cards
  if (to.area === 'footer') return t.footer.find((f) => f.id === to.columnId)?.cards ?? null
  if (to.area === 'child') {
    const parent = findTopLevelPage(t, to.parentKey)
    if (!parent) return null
    parent.children ??= []
    return parent.children
  }
  if (to.area === 'column' && to.zone !== 'page') {
    const col = t.columns.find((c) => c.id === to.columnId)
    if (!col) return null
    if (to.zone === 'loose') return col.loose
    const zone = to.zone
    return col.groups.find((g) => g.id === zone.groupId)?.cards ?? null
  }
  return null
}

export function moveRef(tree: MenuTree, ref: CardRef, to: Place): MenuTree {
  const t = clone(tree)
  const key = refKey(ref)
  const found = findInColumns(t, key)
  const mover: CardRef = { kind: ref.kind, id: ref.id }
  if (found?.children?.length && ref.kind === 'page') mover.children = found.children

  if (to.area === 'tray') {
    stripFromColumns(t, key)
    return t
  }
  if (to.area === 'child') {
    const parent = findTopLevelPage(t, to.parentKey)
    if (ref.kind !== 'page' || !parent || to.parentKey === key) return tree
  }
  // The Give button holds copies (the menu keeps the card), each once: Give's target or one of the other ways.
  if (to.area === 'giveMain') {
    t.give.cards = t.give.cards.filter((r) => refKey(r) !== key)
    t.give.main = { kind: ref.kind, id: ref.id }
    return t
  }
  if (to.area === 'column' && to.zone === 'page') {
    const col = t.columns.find((c) => c.id === to.columnId)
    if (!col) return tree
    stripFromColumns(t, key)
    col.page = { kind: ref.kind, id: ref.id }
    return t
  }
  const before = listFor(t, to)
  if (!before) return tree
  const index = 'index' in to ? to.index : 0
  let anchor = before[index] ? refKey(before[index]) : null
  if (anchor === key) anchor = before[index + 1] ? refKey(before[index + 1]) : null

  if (to.area === 'quick') {
    t.quickLinks = t.quickLinks.filter((r) => refKey(r) !== key)
    delete mover.children
  } else if (to.area === 'give') {
    t.give.cards = t.give.cards.filter((r) => refKey(r) !== key)
    if (t.give.main && refKey(t.give.main) === key) t.give.main = null
    delete mover.children
  } else if (to.area === 'footer') {
    // A copy, like Quick Links: the menu keeps the card; the footer holds it once.
    for (const f of t.footer) f.cards = f.cards.filter((r) => refKey(r) !== key)
    delete mover.children
  } else {
    stripFromColumns(t, key)
    if (to.area === 'child') delete mover.children
  }
  const list = listFor(t, to)!
  const at = anchor ? list.findIndex((r) => refKey(r) === anchor) : -1
  list.splice(at < 0 ? list.length : at, 0, mover)
  return t
}

export function removeQuick(tree: MenuTree, key: string): MenuTree {
  const t = clone(tree)
  t.quickLinks = t.quickLinks.filter((r) => refKey(r) !== key)
  return t
}

export function removeFooterCard(tree: MenuTree, key: string): MenuTree {
  const t = clone(tree)
  for (const f of t.footer) f.cards = f.cards.filter((r) => refKey(r) !== key)
  return t
}

export function removeGiveCard(tree: MenuTree, key: string): MenuTree {
  const t = clone(tree)
  if (t.give.main && refKey(t.give.main) === key) t.give.main = null
  t.give.cards = t.give.cards.filter((r) => refKey(r) !== key)
  return t
}

export const MAX_FOOTER_COLUMNS = 4

export function addFooterColumn(tree: MenuTree, heading: string): MenuTree {
  if (tree.footer.length >= MAX_FOOTER_COLUMNS) return tree
  const t = clone(tree)
  const col: FooterColumn = { id: newId('foot', allIds(t)), heading, cards: [] }
  t.footer.push(col)
  return t
}

export function renameFooterColumn(tree: MenuTree, id: string, heading: string): MenuTree {
  const t = clone(tree)
  const f = t.footer.find((x) => x.id === id)
  if (f) f.heading = heading
  return t
}

/** Its links simply leave the footer; the cards stay wherever else they are. */
export function removeFooterColumn(tree: MenuTree, id: string): MenuTree {
  const t = clone(tree)
  t.footer = t.footer.filter((f) => f.id !== id)
  return t
}

/** `delta` -1 moves the column left, +1 right; past either end it's a no-op. */
export function moveFooterColumn(tree: MenuTree, id: string, delta: -1 | 1): MenuTree {
  const from = tree.footer.findIndex((f) => f.id === id)
  const to = from + delta
  if (from < 0 || to < 0 || to >= tree.footer.length) return tree
  const t = clone(tree)
  const [col] = t.footer.splice(from, 1)
  t.footer.splice(to, 0, col)
  return t
}

export function addColumn(tree: MenuTree, label: string, index?: number): MenuTree {
  const t = clone(tree)
  const col: Column = { id: newId('col', allIds(t)), label, page: null, loose: [], groups: [] }
  t.columns.splice(index ?? t.columns.length, 0, col)
  return t
}

export function renameColumn(tree: MenuTree, id: string, label: string): MenuTree {
  const t = clone(tree)
  const c = t.columns.find((x) => x.id === id)
  if (c) c.label = label
  return t
}

export function setColumnOverview(tree: MenuTree, id: string, overviewLabel: string): MenuTree {
  const t = clone(tree)
  const c = t.columns.find((x) => x.id === id)
  if (c) {
    if (overviewLabel) c.overviewLabel = overviewLabel
    else delete c.overviewLabel
  }
  return t
}

/** Its refs simply stop being placed, so they return to the tray. */
export function removeColumn(tree: MenuTree, id: string): MenuTree {
  const t = clone(tree)
  t.columns = t.columns.filter((c) => c.id !== id)
  return t
}

export function addGroup(tree: MenuTree, columnId: string, title: string, index?: number): MenuTree {
  const t = clone(tree)
  const c = t.columns.find((x) => x.id === columnId)
  if (!c) return tree
  const g: Group = { id: newId('grp', allIds(t)), title, cards: [] }
  c.groups.splice(index ?? c.groups.length, 0, g)
  return t
}

export function renameGroup(tree: MenuTree, columnId: string, groupId: string, title: string): MenuTree {
  const t = clone(tree)
  const g = t.columns.find((x) => x.id === columnId)?.groups.find((x) => x.id === groupId)
  if (g) g.title = title
  return t
}

/** The group's cards go to the column's loose list. */
export function removeGroup(tree: MenuTree, columnId: string, groupId: string): MenuTree {
  const t = clone(tree)
  const c = t.columns.find((x) => x.id === columnId)
  const g = c?.groups.find((x) => x.id === groupId)
  if (!c || !g) return tree
  c.loose.push(...g.cards)
  c.groups = c.groups.filter((x) => x.id !== groupId)
  return t
}

function reorder<T extends { id: string }>(list: T[], id: string, index: number): T[] {
  const from = list.findIndex((x) => x.id === id)
  if (from < 0) return list
  const item = list[from]
  const anchor = list[index] && list[index].id !== id ? list[index].id : list[index + 1]?.id
  const rest = list.filter((x) => x.id !== id)
  const at = anchor ? rest.findIndex((x) => x.id === anchor) : rest.length
  rest.splice(at < 0 ? rest.length : at, 0, item)
  return rest
}

/** `index`: insert before the column currently at that index. */
export function moveColumn(tree: MenuTree, id: string, index: number): MenuTree {
  const t = clone(tree)
  t.columns = reorder(t.columns, id, index)
  return t
}

export function moveGroup(tree: MenuTree, columnId: string, groupId: string, index: number): MenuTree {
  const t = clone(tree)
  const c = t.columns.find((x) => x.id === columnId)
  if (c) c.groups = reorder(c.groups, groupId, index)
  return t
}

/** Keys not placed in a column (items only in Quick Links or the footer count as "not on the menu"). */
export function trayRefs(allKeys: string[], tree: MenuTree): string[] {
  const placed = new Set(collectRefs({ ...emptyTree, columns: tree.columns }).map(refKey))
  return allKeys.filter((k) => !placed.has(k))
}

/**
 * Whether dropping a card at `to` should switch a Hidden card to In menu: it came from the tray into the menu
 * (column, group or column page), or it went into Quick Links. The footer never changes state (it shows Hidden cards). Moves within the board leave the state alone, so a
 * card staff hid on purpose stays hidden; children never show in menus.
 */
export function revealsCard(before: MenuTree, key: string, to: Place): boolean {
  if (to.area === 'quick') return true
  if (to.area !== 'column') return false // footer and Give button show Hidden cards as they are
  // Cards only in Quick Links or the footer still show in the tray, so they count as coming from it.
  return !collectRefs({ ...emptyTree, columns: before.columns }).some((r) => refKey(r) === key)
}
