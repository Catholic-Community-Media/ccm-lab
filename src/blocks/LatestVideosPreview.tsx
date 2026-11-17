'use client'
import { useEffect, useState } from 'react'
import { youtubePlaylistId } from '@/lib/blocks/embeds'
import type { Width } from '@/lib/blocks/schema'
import type { FeedVideo } from '@/lib/blocks/youtubeFeed'
import { LatestVideosBlock } from './LatestVideos'

/** Editor-only: fetches the playlist's newest videos for the preview; nothing is stored in the page layout. */
export function LatestVideosPreview({ url, count, title, width }: { url?: string; count?: number; title?: string; width?: Width }) {
  const listId = url ? youtubePlaylistId(url) : null
  const [loaded, setLoaded] = useState<{ id: string; videos: FeedVideo[] } | null>(null)
  useEffect(() => {
    if (!listId) return
    let live = true
    fetch(`/api/blocks/playlist?list=${encodeURIComponent(listId)}`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { videos: [] }))
      .then((b: { videos?: FeedVideo[] }) => live && setLoaded({ id: listId, videos: b.videos ?? [] }))
      .catch(() => {})
    return () => { live = false }
  }, [listId])
  return <LatestVideosBlock url={url} count={count} title={title} width={width} videos={loaded?.id === listId ? loaded.videos : undefined} editing />
}
