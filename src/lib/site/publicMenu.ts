import { refKey, type CardRef, type MenuTree } from './menuTree'

export type MenuItem = { label: string; href: string; external: boolean; newTab: boolean }
export type ColumnKind = 'menu' | 'page+menu' | 'page'
export type MenuColumn = {
  id: string; label: string; kind: ColumnKind; href?: string; external?: boolean
  overview?: MenuItem; loose: MenuItem[]; groups: { title: string; items: MenuItem[] }[]
}
export type FooterLinks = { heading: string; items: MenuItem[] }
/** `give`: the pages listed under the header's Give button (null when no column is marked Give). */
export type PublicMenu = { columns: MenuColumn[]; quickLinks: MenuItem[]; footer: FooterLinks[]; give: MenuItem[] | null }
export type RefInfo = { label: string; href: string; state: 'inMenu' | 'hidden' | 'off'; external: boolean; newTab: boolean }

export function buildPublicMenu(tree: MenuTree, lookup: (key: string) => RefInfo | undefined): PublicMenu {
  const item = (r: CardRef): MenuItem | null => {
    const i = lookup(refKey(r))
    return i && i.state === 'inMenu' ? { label: i.label, href: i.href, external: i.external, newTab: i.newTab } : null
  }
  const items = (rs: CardRef[]) => rs.map(item).filter((x): x is MenuItem => !!x)
  // The footer also lists Hidden pages (Terms, FCC file…) that stay out of the menu; Off/unknown cards drop out.
  const footerItem = (r: CardRef): MenuItem | null => {
    const i = lookup(refKey(r))
    return i && i.state !== 'off' ? { label: i.label, href: i.href, external: i.external, newTab: i.newTab } : null
  }
  const footer = tree.footer
    .map((f) => ({ heading: f.heading, items: f.cards.map(footerItem).filter((x): x is MenuItem => !!x) }))
    .filter((f) => f.items.length > 0)

  const columns: MenuColumn[] = []
  let give: MenuItem[] | null = null
  for (const c of tree.columns) {
    if (c.give) {
      give = [...items(c.loose), ...c.groups.flatMap((g) => items(g.cards))]
      continue
    }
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
  return { columns, quickLinks: items(tree.quickLinks), footer, give }
}
