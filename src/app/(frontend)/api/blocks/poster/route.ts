import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { hasRole } from '@/access/roles'
import { youtubePlaylistId } from '@/lib/blocks/embeds'
import { videoPoster, vimeoId } from '@/lib/blocks/posters'
import { getVimeoThumbs } from '@/lib/blocks/vimeoThumb'
import { getPlaylistVideos } from '@/lib/blocks/youtubeFeed'

// Editor preview of a YouTube playlist or Vimeo module's still. Signed-in editors/admins only.
export async function GET(req: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!hasRole(user as { role?: string } | null, 'admin', 'editor')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const q = new URL(req.url).searchParams
  const provider = q.get('provider') === 'vimeo' ? 'vimeo' : 'youtube'
  const url = (q.get('url') ?? '').slice(0, 500)
  const list = provider === 'youtube' ? youtubePlaylistId(url) : null
  const vid = provider === 'vimeo' ? vimeoId(url) : null
  const ctx = { videos: list ? { [list]: await getPlaylistVideos(list) } : {}, vimeo: vid ? await getVimeoThumbs([vid]) : {} }
  return NextResponse.json({ poster: videoPoster(provider, url, ctx) }, { headers: { 'Cache-Control': 'private, no-store' } })
}
