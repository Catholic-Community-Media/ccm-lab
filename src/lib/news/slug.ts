import type { PayloadRequest } from 'payload'
import { slugifyUrl } from '@/lib/site/paths'

/** `/news/<slug>` for a story: from the headline, never a section's slug or `feed.xml`, numbered when taken. */
export async function uniqueStorySlug(headline: string, req: PayloadRequest, selfId?: number | string): Promise<string> {
  const base = slugifyUrl(headline).slice(0, 80).replace(/-+$/, '') || 'story'
  const taken = async (s: string) => {
    if (s === 'feed.xml') return true
    const stories = await req.payload.count({ collection: 'newsStories', overrideAccess: true, req, where: { and: [{ slug: { equals: s } }, ...(selfId != null ? [{ id: { not_equals: selfId } }] : [])] } })
    if (stories.totalDocs) return true
    return (await req.payload.count({ collection: 'newsSections', overrideAccess: true, req, where: { slug: { equals: s } } })).totalDocs > 0
  }
  if (!(await taken(base))) return base
  for (let n = 2; ; n++) if (!(await taken(`${base}-${n}`))) return `${base}-${n}`
}
