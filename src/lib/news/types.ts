import type { LitColor } from '@/lib/liturgy/types'
import type { PhotoCredit, PhotoTag } from './photoInfo'
export const NEWS_TAG = 'news'
export const CCM_SECTION_SLUG = 'from-ccm'
export const LIMITS = { title: 200, summary: 400, name: 120 } as const
export const RETENTION_DAYS = 60
export const STORY_STATUSES = [{ value: 'draft', label: 'Draft' }, { value: 'ready', label: 'Ready for review' }, { value: 'published', label: 'Published' }] as const
export type StoryStatus = (typeof STORY_STATUSES)[number]['value']
export const NEWS_WRITERS = ['admin', 'editor', 'events', 'contributor'] as const
export const NEWS_PUBLISHERS = ['admin', 'editor'] as const
/** A card on the public pages: a feed item or a CCM story. */
export type NewsCard = {
  key: string // 'w:<id>' | 's:<id>'
  kind: 'wire' | 'story'
  title: string; summary: string; href: string; external: boolean
  image: string | null; imageAlt: string
  source: string; sectionSlug: string; sectionName: string
  publishedAt: string; featured: boolean; topStoryUntil: string | null
  /** null for feed items */
  storyType: 'news' | 'reflection' | null
  reflection: { date: string; citation: string; lit?: { name: string; color: LitColor } | null } | null
  /** Plan 16: the story's tag and credit, drawn over the photo by the page (null for feed items and reflections). */
  tag: PhotoTag | null
  credit: PhotoCredit | null
}
