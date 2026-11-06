export type NavLink = { label: string; href: string; external: boolean }
export type FooterColumn = { heading: string; links: NavLink[] }
export type SiteChrome = {
  orgName: string
  legalName: string
  primary: NavLink[]
  quick: { listen: NavLink; watch: NavLink; give: NavLink }
  footerColumns: FooterColumn[]
  footerNote: string
  socials: { platform: 'facebook' | 'instagram' | 'x' | 'youtube' | 'email'; url: string }[]
  contact: { email?: string; phone?: string; address?: string }
  ein: string
  fccPublicFiles: NavLink[]
  legalLinks: NavLink[]
}

export const SITE_CHROME_TAG = 'site-chrome'

type RawLink = { label?: string | null; href?: string | null }

function toLink(raw: RawLink | null | undefined): NavLink | null {
  const label = raw?.label?.trim()
  const href = raw?.href?.trim()
  if (!label || !href) return null
  if (href.startsWith('/') && !href.startsWith('//')) return { label, href, external: false }
  if (/^https?:\/\//i.test(href)) return { label, href, external: true }
  if (/^mailto:|^tel:/i.test(href)) return { label, href, external: true }
  return null
}

const links = (rows: RawLink[] | null | undefined) => (rows ?? []).map(toLink).filter((l): l is NavLink => l !== null)

export function normalizeSiteChrome(settings: unknown, navigation: unknown): SiteChrome {
  const s = (settings ?? {}) as Record<string, any>
  const n = (navigation ?? {}) as Record<string, any>
  const quick = (label: string, href: unknown, fallback: string) =>
    toLink({ label, href: typeof href === 'string' && href ? href : fallback }) ?? { label, href: fallback, external: false }
  return {
    orgName: s.orgName || 'Catholic Community Media',
    legalName: s.legalName || 'Catholic Community Radio',
    primary: links(n.primary),
    quick: {
      listen: quick('Listen', s.quickListenHref, '/listen'),
      watch: quick('Watch', s.quickWatchHref, 'https://catholiccommunity-media.lightcast.com/'),
      give: quick('Give', s.quickGiveHref, 'https://catholiccommunityradio.org/donate'),
    },
    footerColumns: (n.footerColumns ?? [])
      .map((c: any) => ({ heading: (c?.heading ?? '').trim(), links: links(c?.links) }))
      .filter((c: FooterColumn) => c.heading && c.links.length),
    footerNote: s.footerNote || '',
    socials: (s.socials ?? [])
      .filter((x: any) => x?.platform && /^https?:\/\/|^mailto:/i.test(x?.url ?? ''))
      .map((x: any) => ({ platform: x.platform, url: x.url })),
    contact: { email: s.contactEmail || undefined, phone: s.contactPhone || undefined, address: s.contactAddress || undefined },
    ein: (s.ein ?? '').trim(),
    fccPublicFiles: links(s.fccPublicFiles),
    legalLinks: links(s.legalLinks),
  }
}
