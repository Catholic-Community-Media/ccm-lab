/**
 * Photos are cached for a day in browsers and a week at the CDN (cost report 2026-11-23). Their addresses carry the
 * record's last save (`?v=<ms>`), so a replaced or edited photo gets a new address and shows at once; reusing a photo
 * keeps the same address and the same cached copy.
 */
export function versionedUrl(url: string | null | undefined, updatedAt: string | null | undefined): string | null {
  if (!url) return url ?? null
  const ms = updatedAt ? Date.parse(updatedAt) : NaN
  const base = url.replace(/\?v=\d+$/, '')
  return Number.isFinite(ms) ? `${base}?v=${ms}` : url
}

type MediaDoc = { updatedAt?: string | null; url?: string | null; thumbnailURL?: string | null; sizes?: Record<string, { url?: string | null } | undefined> | null }

export function versionMedia<T extends MediaDoc>(doc: T): T {
  const v = (u: string | null | undefined) => versionedUrl(u, doc.updatedAt)
  const sizes = doc.sizes
    ? Object.fromEntries(Object.entries(doc.sizes).map(([k, s]) => [k, s ? { ...s, url: v(s.url) } : s]))
    : doc.sizes
  return { ...doc, url: v(doc.url), thumbnailURL: v(doc.thumbnailURL), sizes }
}
