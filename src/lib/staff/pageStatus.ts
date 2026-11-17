import type { PageState } from '@/lib/site/states'

type LatestPage = { id: number; name?: string | null; url?: string | null; state?: string | null; _status?: string | null; updatedAt: string }
type LivePage = { id: number; _status?: string | null }

export type PageStatus = { id: number; name: string; url: string; state: PageState; published: boolean; draftChanges: boolean; updatedAt: string }

const st = (s: unknown): PageState => (s === 'inMenu' || s === 'hidden' || s === 'off' ? s : 'off')

/**
 * `latest`: pages found with draft: true (each page's newest version). `live`: draft: false (the main document, which only
 * publishing changes). Published = the live doc is published; draft changes = published and the newest version is a draft.
 */
export function pageStatuses(latest: LatestPage[], live: LivePage[]): PageStatus[] {
  const published = new Set(live.filter((p) => p._status === 'published').map((p) => p.id))
  return latest.map((p) => {
    const isPublished = published.has(p.id)
    return { id: p.id, name: p.name ?? '', url: p.url ?? '', state: st(p.state), published: isPublished, draftChanges: isPublished && p._status === 'draft', updatedAt: p.updatedAt }
  })
}

export type Chip = { label: string; tone: 'live' | 'draft' | 'hidden' | 'off' }
export function chipFor(p: Pick<PageStatus, 'state' | 'published' | 'draftChanges'>): Chip {
  if (p.state === 'off') return { label: 'Off', tone: 'off' }
  if (!p.published) return { label: 'Not published yet', tone: 'draft' }
  if (p.state === 'hidden') return p.draftChanges ? { label: 'Hidden · draft changes', tone: 'draft' } : { label: 'Hidden', tone: 'hidden' }
  return p.draftChanges ? { label: 'Live · draft changes', tone: 'draft' } : { label: 'Live', tone: 'live' }
}
