export const RESERVED: ReadonlySet<string> = new Set([
  'admin', 'api', '_next', 'lab-access', 'secure', 'listen', 'watch', 'schedule', 'shows', 'staff', 'terms', 'give', 'events', 'calendar',
  'news', 'reflections', 'media', 'brand', 'icons', 'popout', 'player', 'design', 'today', 'robots.txt', 'sitemap.xml', 'favicon.ico', 'test-fixtures',
])
const SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const isValidUrlSegment = (s: string) => s.length >= 1 && s.length <= 80 && SEGMENT.test(s)
export const isValidAlias = (s: string) => s.length >= 1 && s.length <= 200 && s.split('/').every(isValidUrlSegment)
export const firstSegment = (path: string) => path.replace(/^\/+/, '').split('/')[0] ?? ''
export const isReserved = (path: string) => RESERVED.has(firstSegment(path))

export function normalizeAlias(input: string): string {
  return input.trim().toLowerCase().replace(/^https?:\/\/[^/]+/, '').replace(/^\/+|\/+$/g, '')
}

export function slugifyUrl(name: string): string {
  return name.toLowerCase().replace(/&/g, ' and ').replace(/['']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '')
}
