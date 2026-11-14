import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { hasRole } from '@/access/roles'
import { youtubePlaylistId } from '@/lib/blocks/embeds'
import { getPlaylistVideos } from '@/lib/blocks/youtubeFeed'

// Editor preview of the Latest videos module. Signed-in editors/admins only; takes a bare playlist id or a YouTube link.
export async function GET(req: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!hasRole(user as { role?: string } | null, 'admin', 'editor')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const raw = new URL(req.url).searchParams.get('list') ?? ''
  const id = youtubePlaylistId(`https://www.youtube.com/playlist?list=${encodeURIComponent(raw)}`)
  if (!id) return NextResponse.json({ videos: [] })
  return NextResponse.json({ videos: await getPlaylistVideos(id) }, { headers: { 'Cache-Control': 'private, no-store' } })
}
