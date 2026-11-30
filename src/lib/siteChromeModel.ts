import { richHtml } from '@/lib/richText/toHtml'
import { textToLexical } from '@/lib/richText/textToLexical'
import type { MenuItem } from '@/lib/site/publicMenu'
export type NavLink = { label: string; href: string; external: boolean }
export type SiteChrome = {
  orgName: string
  legalName: string
  primary: NavLink[]
  quick: { listen: NavLink; watch: NavLink; give: NavLink }
  /** Mission and 501(c)(3) statements (Site settings → Footer) as sanitized HTML; '' when empty. */
  footerMissionHtml: string
  nonprofitHtml: string
  socials: { platform: 'facebook' | 'instagram' | 'x' | 'youtube' | 'email'; url: string }[]
  contact: { email?: string; phone?: string; address?: string }
  ein: string
  fccPublicFiles: NavLink[]
  legalLinks: NavLink[]
  affiliate: { src: string; alt: string; width: number; height: number; href?: string } | null
  /** CCM app store links (Site settings); empty ones are left out. */
  apps: AppLinks
  /** Home hero wording (Site settings → Home page); blank fields fall back to HERO_DEFAULTS. */
  hero: HeroCopy
}

export type HeroCopy = { kicker: string; headline: string; giveNote: string }
export const HERO_DEFAULTS: HeroCopy = { kicker: 'On air', headline: 'Catholic radio, on air now.', giveNote: 'Secure gift through Zeffy' }
const orDefault = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v.trim() : fallback)

export type AppLinks = { ios?: string; android?: string; roku?: string; fireTv?: string }

export { SITE_CHROME_TAG } from './siteChromeTag'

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

/** The upload must be populated (depth ≥ 1); a bare id means the media doc wasn't loaded. */
function toAffiliate(media: unknown, href: unknown): SiteChrome['affiliate'] {
  const m = media as { url?: string; alt?: string; width?: number; height?: number } | null
  if (!m || typeof m !== 'object' || !m.url || !m.width || !m.height) return null
  const link = typeof href === 'string' ? toLink({ label: 'x', href }) : null
  return { src: m.url, alt: m.alt || 'We are an EWTN Radio Affiliate', width: m.width, height: m.height, href: link?.href }
}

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
      // Give's target is set in Menu & pages (see withGiveButton); quickGiveHref is no longer read.
      give: { label: 'Give', href: '/donate', external: false },
    },
    // footerNote (plain textarea) was replaced by footerMission in Plan 17; read it only until the mission is set.
    footerMissionHtml: richHtml(s.footerMission) || (typeof s.footerNote === 'string' && s.footerNote.trim() ? richHtml(textToLexical(s.footerNote)) : ''),
    nonprofitHtml: richHtml(s.nonprofitNote),
    socials: (s.socials ?? [])
      .filter((x: any) => x?.platform && /^https?:\/\/|^mailto:/i.test(x?.url ?? ''))
      .map((x: any) => ({ platform: x.platform, url: x.url })),
    contact: { email: s.contactEmail || undefined, phone: s.contactPhone || undefined, address: s.contactAddress || undefined },
    ein: (s.ein ?? '').trim(),
    fccPublicFiles: links(s.fccPublicFiles),
    legalLinks: links(s.legalLinks),
    affiliate: toAffiliate(s.affiliateBadge, s.affiliateHref),
    apps: {
      ios: s.appIosUrl || undefined,
      android: s.appAndroidUrl || undefined,
      roku: s.appRokuUrl || undefined,
      fireTv: s.appFireTvUrl || undefined,
    },
    hero: {
      kicker: orDefault(s.heroKicker, HERO_DEFAULTS.kicker),
      headline: orDefault(s.heroHeadline, HERO_DEFAULTS.headline),
      giveNote: orDefault(s.heroGiveNote, HERO_DEFAULTS.giveNote),
    },
  }
}

/** Points Give (header, phone menu, footer) at the Give button's target from Menu & pages; /donate when none is set. */
export function withGiveButton(chrome: SiteChrome, main: MenuItem | null): SiteChrome {
  const give: NavLink = { label: 'Give', href: main?.href ?? '/donate', external: main?.external ?? false }
  return { ...chrome, quick: { ...chrome.quick, give } }
}
