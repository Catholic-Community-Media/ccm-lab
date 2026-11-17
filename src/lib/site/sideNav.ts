import { refKey, type CardRef, type MenuTree } from './menuTree'
import type { RefInfo } from './publicMenu'

export type SideNavItem = { label: string; href: string; current: boolean }
export type SideNav = { parent: SideNavItem | null; items: SideNavItem[] }

/** Parent + its children (In menu only) for a page that is a parent or a child on the board; null otherwise. */
export function buildSideNav(tree: MenuTree, lookup: (key: string) => RefInfo | undefined, pageKey: string): SideNav | null {
  const tops: CardRef[] = tree.columns.flatMap((c) => [...c.loose, ...c.groups.flatMap((g) => g.cards)])
  const parent = tops.find((r) => refKey(r) === pageKey && r.children?.length) ?? tops.find((r) => r.children?.some((k) => refKey(k) === pageKey))
  if (!parent) return null
  const item = (r: CardRef): SideNavItem | null => {
    const i = lookup(refKey(r))
    return i && i.state === 'inMenu' ? { label: i.label, href: i.href, current: refKey(r) === pageKey } : null
  }
  const items = (parent.children ?? []).map(item).filter((x): x is SideNavItem => !!x)
  const p = item(parent)
  if (!p && !items.length) return null
  return { parent: p, items }
}
