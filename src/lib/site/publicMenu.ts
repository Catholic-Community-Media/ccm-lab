import { refKey, type CardRef, type MenuTree } from './menuTree'

export type MenuItem = { label: string; href: string; external: boolean; newTab: boolean }
export type ColumnKind = 'menu' | 'page+menu' | 'page'
export type MenuColumn = {
  id: string; label: string; kind: ColumnKind; href?: string; external?: boolean
  overview?: MenuItem; loose: MenuItem[]; groups: { title: string; items: MenuItem[] }[]
}
export type PublicMenu = { columns: MenuColumn[]; quickLinks: MenuItem[] }
export type RefInfo = { label: string; href: string; state: 'inMenu' | 'hidden' | 'off'; external: boolean; newTab: boolean }

export function buildPublicMenu(tree: MenuTree, lookup: (key: string) => RefInfo | undefined): PublicMenu {
  const item = (r: CardRef): MenuItem | null => {
    const i = lookup(refKey(r))
    return i && i.state === 'inMenu' ? { label: i.label, href: i.href, external: i.external, newTab: i.newTab } : null
  }
  const items = (rs: CardRef[]) => rs.map(item).filter((x): x is MenuItem => !!x)

  const columns: MenuColumn[] = []
  for (const c of tree.columns) {
    const page = c.page ? item(c.page) : null
    const loose = items(c.loose)
    const groups = c.groups.map((g) => ({ title: g.title, items: items(g.cards) })).filter((g) => g.items.length > 0)
    const hasItems = loose.length > 0 || groups.length > 0
    if (!page && !hasItems) continue
    const col: MenuColumn = { id: c.id, label: c.label, kind: page ? (hasItems ? 'page+menu' : 'page') : 'menu', loose, groups }
    if (page) {
      col.href = page.href
      col.external = page.external
      if (hasItems) col.overview = { label: c.overviewLabel || 'Overview', href: page.href, external: page.external, newTab: page.newTab }
    }
    columns.push(col)
  }
  return { columns, quickLinks: items(tree.quickLinks) }
}
