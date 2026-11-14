import type { CardRef } from './menuTree'

const OUR_HOSTS = /^https?:\/\/(www\.)?catholiccommunityradio\.org(?=\/|$)/i

/** Our own path ("" for home) for a site path or an old eCatholic URL; null for other sites, mailto:, tel:. */
export function sitePath(href: string): string | null {
  const h = href.trim()
  let path: string
  if (h.startsWith('/') && !h.startsWith('//')) path = h
  else if (OUR_HOSTS.test(h)) path = h.replace(OUR_HOSTS, '')
  else return null
  return path.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '').toLowerCase()
}

type Id = number | string
export type FooterMatchCtx = {
  systems: { id: Id; route: string; aliases: string[] }[]
  pages: { id: Id; url: string | null; aliases: string[] }[]
  links: { id: Id; href: string }[]
}

const sameHref = (a: string, b: string) => a.trim().replace(/^http:/i, 'https:').replace(/\/+$/, '') === b.trim().replace(/^http:/i, 'https:').replace(/\/+$/, '')

/** The board card an old footer link should become: built-in page, page (URL or alias), existing Link card, else null. */
export function matchFooterLink(href: string, ctx: FooterMatchCtx): CardRef | null {
  const path = sitePath(href)
  if (path !== null) {
    const sys = ctx.systems.find((s) => s.route.replace(/^\/+/, '') === path) ?? ctx.systems.find((s) => s.aliases.includes(path))
    if (sys) return { kind: 'system', id: sys.id }
    const page = ctx.pages.find((p) => p.url === path) ?? ctx.pages.find((p) => p.aliases.includes(path))
    if (page) return { kind: 'page', id: page.id }
  }
  const link = ctx.links.find((l) => sameHref(l.href, href))
  return link ? { kind: 'link', id: link.id } : null
}
