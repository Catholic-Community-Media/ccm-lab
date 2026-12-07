import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import type { Media } from '@/payload-types'
import { resolvePath } from '@/lib/site/aliasMap'
import { resolveLegacyPath } from '@/lib/site/legacyPaths'
import { getAliasMap, getPageByUrl } from '@/lib/site/queries'
import { PageView } from '../pages/PageView'

export const revalidate = 3600
export const dynamicParams = true
export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ path: string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { path } = await params
  if (path.length !== 1) return {}
  const page = await getPageByUrl(path[0].toLowerCase())
  if (!page || page.kind === 'secure') return {}
  const card = typeof page.bannerImage === 'object' && page.bannerImage ? (page.bannerImage as Media).sizes?.card?.url : null
  return {
    title: page.tabTitle || page.name,
    description: page.searchDescription || undefined,
    ...(page.state === 'hidden' ? { robots: { index: false } } : {}),
    ...(card ? { openGraph: { images: [card] } } : {}),
  }
}

export default async function CatchAll({ params }: Props) {
  const { path: segs } = await params
  let path: string
  try {
    path = segs.map(decodeURIComponent).join('/').toLowerCase()
  } catch {
    notFound()
  }
  if (segs.length === 1) {
    const page = await getPageByUrl(path)
    if (page) {
      if (page.kind === 'secure') redirect('/secure/' + page.url)
      return <PageView page={page} />
    }
  }
  const target = resolvePath(await getAliasMap(), path) ?? resolveLegacyPath(path)
  if (target) permanentRedirect(target)
  notFound()
}
