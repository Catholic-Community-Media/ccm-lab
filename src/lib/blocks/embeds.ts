const YT_ID = /^[A-Za-z0-9_-]{11}$/
const LIST_ID = /^[A-Za-z0-9_-]{10,64}$/

/** The playlist id of a youtube.com link carrying `list=` (playlist page or a video inside a playlist). */
export function youtubePlaylistId(input: string): string | null {
  let u: URL
  try { u = new URL(input.trim()) } catch { return null }
  const host = u.hostname.replace(/^www\.|^m\./, '')
  if (host !== 'youtube.com' && host !== 'youtu.be' && host !== 'youtube-nocookie.com') return null
  const list = u.searchParams.get('list')
  return list && LIST_ID.test(list) ? list : null
}

/** A playlist as staff paste it (a YouTube link carrying `list=`, or the bare ID) → the ID, or null. */
export function toPlaylistId(input: unknown): string | null {
  const s = typeof input === 'string' ? input.trim() : ''
  if (!s) return null
  return youtubePlaylistId(s) ?? (LIST_ID.test(s) ? s : null)
}

export function youtubeEmbed(input: string): string | null {
  const s = input.trim()
  if (YT_ID.test(s)) return `https://www.youtube-nocookie.com/embed/${s}`
  const list = youtubePlaylistId(s)
  if (list) return `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`
  let u: URL
  try { u = new URL(s) } catch { return null }
  const host = u.hostname.replace(/^www\.|^m\./, '')
  let id: string | null = null
  if (host === 'youtu.be') id = u.pathname.slice(1)
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = u.searchParams.get('v') ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1] ?? null
  }
  return id && YT_ID.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null
}

export function vimeoEmbed(input: string): string | null {
  let u: URL
  try { u = new URL(input.trim()) } catch { return null }
  const host = u.hostname.replace(/^www\./, '')
  const id = host === 'vimeo.com' ? u.pathname.match(/^\/(\d+)/)?.[1] : host === 'player.vimeo.com' ? u.pathname.match(/^\/video\/(\d+)/)?.[1] : null
  return id ? `https://player.vimeo.com/video/${id}` : null
}

export function mapsEmbed(input: string): string | null {
  const s = input.trim()
  if (!s) return null
  if (/^https:\/\/www\.google\.com\/maps\/embed\?/.test(s)) return s
  if (/^https?:\/\//.test(s)) return null
  return `https://www.google.com/maps?q=${encodeURIComponent(s)}&output=embed`
}

/** The embed link of a Zeffy form (donation, ticketing or newsletter), from its link or from Zeffy's pasted embed code. */
export function zeffyEmbed(input: string): string | null {
  const m = zeffyFormPath(input)?.match(/\/embed\/([a-z-]+)\/([A-Za-z0-9-]+)$/)
  return m ? `https://www.zeffy.com/embed/${m[1]}/${m[2]}` : null
}

const ZEFFY_FORM = String.raw`(\/[a-z]{2}(?:-[A-Z]{2})?)?\/(?:embed\/)?(donation-form|ticketing|newsletter-form)\/([A-Za-z0-9-]+)`

/**
 * The Zeffy form path (e.g. `/embed/donation-form/slug`) for Zeffy's own embed script, from either Zeffy's pasted embed
 * code (`data-zeffy-embed data-form-url="…"`) or a zeffy.com form link. Only the path is kept, never the pasted code.
 */
export function zeffyFormPath(input: string): string | null {
  const s = input.trim()
  const attr = s.match(new RegExp(String.raw`data-form-url=(["'])${ZEFFY_FORM}\1`))
  if (attr) return `${attr[2] ?? ''}/embed/${attr[3]}/${attr[4]}`
  let u: URL
  try { u = new URL(s) } catch { return null }
  if (u.protocol !== 'https:' || u.hostname !== 'www.zeffy.com') return null
  const m = u.pathname.match(new RegExp(String.raw`^${ZEFFY_FORM}\/?$`))
  return m ? `${m[1] ?? ''}/embed/${m[2]}/${m[3]}` : null
}
