import { unstable_cache } from 'next/cache'

/** Throws on failure so a failed lookup is never cached for a day. */
async function fetchThumb(id: string): Promise<string> {
  const url = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${id}`)}&width=1280`
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
  if (!res.ok) throw new Error(`Vimeo oEmbed ${res.status}`)
  const t = ((await res.json()) as { thumbnail_url?: string }).thumbnail_url
  if (!t || !/^https:\/\//.test(t)) throw new Error('Vimeo oEmbed: no thumbnail')
  return t
}
const cached = unstable_cache(fetchThumb, ['vimeo-thumb-v1'], { revalidate: 86_400 })

/** Vimeo's public still for a video id (via oEmbed, cached a day), or null. Never throws. */
export async function getVimeoThumb(id: string): Promise<string | null> {
  try { return await cached(id) } catch { return null }
}

/** id → still for every id that has one. */
export async function getVimeoThumbs(ids: string[]): Promise<Record<string, string>> {
  const pairs = await Promise.all(ids.map(async (id) => [id, await getVimeoThumb(id)] as const))
  return Object.fromEntries(pairs.filter((p): p is readonly [string, string] => p[1] !== null))
}
