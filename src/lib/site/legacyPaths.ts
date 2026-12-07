import legacyEventSlugs from './legacyEventSlugs.json'
// Old eCatholic URLs (sitemap crawl 2026-12-07, ~/Projects/ccm-ecatholic-archive). Checked after real pages and editor
// aliases, so staff can always override one by giving a page that URL or alias. Unknown paths stay a real 404.
const EXACT: Record<string, string> = {
  'about-us': '/story',
  'contact-us': '/contact',
  'ambassador-1': '/ambassador',
  underwrite: '/underwriting',
  'saint-carlo-acutis-club': '/st-carlo-acutis-club',
  carlo: '/st-carlo-acutis-club', // carlo.ccmedia.live short link
  'carlo-thanks': '/st-carlo-acutis-club',
  'fulton-sheen-circle': '/blessed-fulton-sheen-circle',
  sheen: '/blessed-fulton-sheen-circle', // sheen.ccmedia.live short link
  'sheen-thanks': '/blessed-fulton-sheen-circle',
  programming: '/schedule',
  'baton-rouge': '/schedule?market=br',
  'new-orleans': '/schedule?market=nola',
  'wake-up': '/shows/wake-up',
  'cross-training': '/shows',
  'fr-mark-beard-homilies': '/shows',
  live: '/listen',
  'listen-live': '/listen', // listen.ccradio.live short link
  overflow: '/listen',
  app: '/app-support',
  'bulletin-inserts': '/resources',
  bulletins: '/resources',
  'community-events': '/events',
  'events-news': '/events',
  'submit-an-event': '/events/submit',
  'johnny-hebert-gospel-reflections': '/reflections',
  blog: '/news',
  photoalbums: '/',
  scavi: '/',
}

const PREFIX: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^people\/.+/, () => '/staff'],
  [/^photoalbums\/.+/, () => '/'],
  [/^documents\/.+/, () => '/resources'],
  [/^pages\/\d+\/([a-z0-9-]+)$/, (m) => `/${m[1]}`],
]

export function resolveLegacyPath(path: string): string | undefined {
  const k = path.trim().toLowerCase().replace(/^\/+|\/+$/g, '')
  if (!k) return undefined
  if (k in EXACT) return EXACT[k]
  for (const [re, to] of PREFIX) {
    const m = k.match(re)
    if (m) return to(m)
  }
  return undefined
}

const EVENT_SLUGS: ReadonlySet<string> = new Set(legacyEventSlugs)

/** One of the ~690 past community events in eCatholic's sitemap (all expired); their old links go to /events. */
export const isLegacyEventSlug = (slug: string) => EVENT_SLUGS.has(slug.trim().toLowerCase())
