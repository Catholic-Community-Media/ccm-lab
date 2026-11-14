import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Media, Page } from '@/payload-types'
import { parseHeadCode } from '@/lib/site/headCode'
import { validateLayout } from '@/lib/blocks/layout'
import { hydrateLayout } from '@/lib/blocks/hydrate'
import { getSideNavFor } from '@/lib/site/queries'
import { getStaffDirectory } from '@/lib/staff/queries'
import { LayoutView } from '@/blocks/LayoutView'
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
  const needsData = !!layoutResult && layoutResult.layout.content.some((b) => b.type === 'People' || b.type === 'SideNav')
  const [directory, sideNav] = needsData ? await Promise.all([getStaffDirectory(), getSideNavFor(`page:${page.id}`)]) : [null, null]
  const layout = layoutResult ? (needsData ? hydrateLayout(layoutResult.layout, { pageKey: `page:${page.id}`, staff: directory!.sections, sideNav }) : layoutResult.layout) : null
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
    </main>
  )
}
