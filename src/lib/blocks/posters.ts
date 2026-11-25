import type { FeedVideo } from './youtubeFeed'
import { youtubePlaylistId } from './embeds'

const YT_ID = /^[A-Za-z0-9_-]{11}$/

/** The single video a YouTube link points at (even inside a playlist), or null for a bare playlist. */
export function youtubeVideoId(input: string): string | null {
  const s = input.trim()
  if (YT_ID.test(s)) return s
  let u: URL
  try { u = new URL(s) } catch { return null }
  const host = u.hostname.replace(/^www\.|^m\./, '')
  const id = host === 'youtu.be' ? u.pathname.slice(1)
    : host === 'youtube.com' || host === 'youtube-nocookie.com' ? (u.searchParams.get('v') ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1] ?? null)
    : null
  return id && YT_ID.test(id) ? id : null
}

/** YouTube's stills, sharpest first: maxres only exists for HD uploads, so the facade falls back down the list. */
export const youtubeThumbs = (id: string): string[] => ['maxresdefault', 'sddefault', 'hqdefault'].map((n) => `https://i.ytimg.com/vi/${id}/${n}.jpg`)

export function vimeoId(input: string): string | null {
  let u: URL
  try { u = new URL(input.trim()) } catch { return null }
  const host = u.hostname.replace(/^www\./, '')
  return (host === 'vimeo.com' ? u.pathname.match(/^\/(\d+)/)?.[1] : host === 'player.vimeo.com' ? u.pathname.match(/^\/video\/(\d+)/)?.[1] : null) ?? null
}

export type PosterCtx = { videos?: Record<string, FeedVideo[]>; vimeo?: Record<string, string> }

/** Still(s) for a video module or hero player: its own frame, a playlist's newest video, or Vimeo's thumbnail; [] = brand fill. */
export function videoPoster(provider: 'youtube' | 'vimeo', url: string, ctx: PosterCtx): string[] {
  if (provider === 'vimeo') {
    const id = vimeoId(url)
    const t = id ? ctx.vimeo?.[id] : undefined
    return t ? [t] : []
  }
  const vid = youtubeVideoId(url)
  if (vid) return youtubeThumbs(vid)
  const list = youtubePlaylistId(url) ?? (/^[A-Za-z0-9_-]{10,64}$/.test(url.trim()) ? url.trim() : null)
  const newest = list ? ctx.videos?.[list]?.[0] : undefined
  return newest ? youtubeThumbs(newest.videoId) : []
}
