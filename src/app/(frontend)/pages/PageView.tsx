import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Media, Page } from '@/payload-types'
import { parseHeadCode } from '@/lib/site/headCode'
import { allBlocks, validateLayout } from '@/lib/blocks/layout'
import { formIds, hasTodayBlock, hydrateLayout, latestNewsSpecs, playlistIds, upcomingSpecs, vimeoIds } from '@/lib/blocks/hydrate'
import { getLatest } from '@/lib/news/queries'
import { getUpcoming } from '@/lib/events/queries'
import { getSideNavFor } from '@/lib/site/queries'
import { getPublicForms } from '@/lib/forms/queries'
import { getStaffDirectory } from '@/lib/staff/queries'
import { getVimeoThumbs } from '@/lib/blocks/vimeoThumb'
import { getPlaylistVideos, type FeedVideo } from '@/lib/blocks/youtubeFeed'
import { LayoutView } from '@/blocks/LayoutView'
import { EditThisPage } from '@/components/EditThisPage'
import { HeadTags } from './HeadTags'
import './page.css'

export async function PageView({ page }: { page: Page }) {
  const banner = typeof page.bannerImage === 'object' && page.bannerImage ? (page.bannerImage as Media) : null
  const size = banner?.sizes?.banner
  const bannerUrl = size?.url ?? banner?.url
  const parsed = page.headCode ? parseHeadCode(page.headCode) : null
  const tags = parsed && 'tags' in parsed ? parsed.tags : []
  const v = page.layout ? validateLayout(page.layout) : null
  const layoutResult = v?.ok ? v : null
  const needsData = !!layoutResult && allBlocks(layoutResult.layout).some((b) => b.type === 'People' || b.type === 'SideNav')
  const [directory, sideNav] = needsData ? await Promise.all([getStaffDirectory(), getSideNavFor(`page:${page.id}`)]) : [null, null]
  const lists = layoutResult ? playlistIds(layoutResult.layout) : []
  const videos: Record<string, FeedVideo[]> = Object.fromEntries(await Promise.all(lists.map(async (id) => [id, await getPlaylistVideos(id)] as const)))
  const vimeo = layoutResult ? await getVimeoThumbs(vimeoIds(layoutResult.layout)) : {}
  const hasVideo = !!layoutResult && allBlocks(layoutResult.layout).some((b) => b.type === 'YouTube' || b.type === 'Vimeo')
  const fids = layoutResult ? formIds(layoutResult.layout) : []
  const forms = fids.length ? await getPublicForms(fids) : {}
  const specs = layoutResult ? upcomingSpecs(layoutResult.layout) : []
  const upcoming = Object.fromEntries(await Promise.all(specs.map(async (s) => [`${s.count}:${s.kind ?? 'all'}`, await getUpcoming(s.count, s.kind)] as const)))
  const newsSpecs = layoutResult ? latestNewsSpecs(layoutResult.layout) : []
  const news = Object.fromEntries(await Promise.all(newsSpecs.map(async (s) => [s.key, await getLatest(s.count, s.sections)] as const)))
  const wantToday = layoutResult ? hasTodayBlock(layoutResult.layout) : false
  const today = wantToday ? await (await import('@/lib/liturgy/queries')).getToday() : null
  const hydrate = wantToday || needsData || hasVideo || lists.length > 0 || fids.length > 0 || specs.length > 0 || newsSpecs.length > 0
  const layout = layoutResult ? (hydrate ? hydrateLayout(layoutResult.layout, { pageKey: `page:${page.id}`, staff: directory?.sections ?? [], sideNav, videos, vimeo, forms, upcoming, news, today }) : layoutResult.layout) : null
  return (
    <main className="page cms-page">
      {tags.length > 0 && <HeadTags tags={tags} pageId={page.id} />}
      {banner && bannerUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="cms-banner" src={bannerUrl} width={size?.width ?? 1920} height={size?.height ?? 442} alt={banner.alt} />
      )}
      <h1 className={page.showHeading === false ? 'sr-only-h1' : undefined}>{page.name}</h1>
      {layout ? (
        <div className="cms-body"><LayoutView layout={layout} /></div>
      ) : page.content ? (
        <div className="cms-body"><RichText data={page.content} /></div>
      ) : null}
      <EditThisPage pageId={page.id} />
    </main>
  )
}
