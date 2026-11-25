'use client'
import { useEffect, useState } from 'react'
import { videoPoster, youtubeVideoId } from '@/lib/blocks/posters'
import type { Width } from '@/lib/blocks/schema'
import { VideoBlock } from './VideoEmbed'

/** Editor-only: a YouTube video's still needs no lookup; a playlist's or a Vimeo video's comes from /api/blocks/poster. */
export function VideoPreview(p: { provider: 'youtube' | 'vimeo'; url?: string; title?: string; width?: Width }) {
  const url = p.url?.trim() ?? ''
  const direct = p.provider === 'youtube' && youtubeVideoId(url) ? videoPoster('youtube', url, {}) : null
  const [loaded, setLoaded] = useState<{ key: string; poster: string[] } | null>(null)
  const key = `${p.provider}:${url}`
  useEffect(() => {
    if (direct || !url) return
    let live = true
    const t = setTimeout(() => {
      fetch(`/api/blocks/poster?provider=${p.provider}&url=${encodeURIComponent(url)}`, { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : { poster: [] }))
        .then((b: { poster?: string[] }) => live && setLoaded({ key, poster: b.poster ?? [] }))
        .catch(() => {})
    }, 400) // wait for typing to settle
    return () => { live = false; clearTimeout(t) }
  }, [key, direct, url, p.provider])
  return <VideoBlock {...p} editing poster={direct ?? (loaded?.key === key ? loaded.poster : undefined)} />
}
