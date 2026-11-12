import type { RefInfo } from './publicMenu'

type PageDoc = { menuLabel?: string | null; url?: string | null; state?: string | null }
type LinkDoc = { label?: string | null; href?: string | null; state?: string | null; newTab?: boolean | null }
type SystemDoc = { menuLabel?: string | null; route?: string | null; state?: string | null }

const st = (s: unknown): RefInfo['state'] => (s === 'inMenu' || s === 'hidden' || s === 'off' ? s : 'off')

/** Works for plain pages and secure pages (a secure page's friendly href is /<url>; the catch-all redirects). */
export const pageInfo = (d: PageDoc): RefInfo => ({
  label: d.menuLabel ?? '', href: `/${d.url ?? ''}`, state: st(d.state), external: false, newTab: false,
})

export const linkInfo = (d: LinkDoc): RefInfo => {
  const href = d.href ?? ''
  const external = href.startsWith('http')
  return { label: d.label ?? '', href, state: st(d.state), external, newTab: external && d.newTab !== false }
}

export const systemInfo = (d: SystemDoc): RefInfo => ({
  label: d.menuLabel ?? '', href: d.route ?? '/', state: st(d.state), external: false, newTab: false,
})
