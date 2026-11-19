import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { isNewsWriter } from '@/lib/news/storyAccess'
import { LIMITS, NEWS_TAG } from '@/lib/news/types'

/** One story from a partner feed: summary + link out only (never the article text). Staff use the Wire view, not this list. */
export const WireItems: CollectionConfig = {
  slug: 'wireItems',
  labels: { singular: 'Wire item', plural: 'Wire items' },
  admin: { group: 'News', useAsTitle: 'title', hidden: true },
  access: { read: isNewsWriter, create: () => false, update: isEditorOrAdmin, delete: isAdmin },
  hooks: { afterChange: [() => safeRevalidateTag(NEWS_TAG)] },
  fields: [
    { name: 'feed', type: 'relationship', relationTo: 'newsFeeds', required: true, index: true },
    { name: 'section', type: 'relationship', relationTo: 'newsSections', required: true, index: true },
    { name: 'guid', type: 'text', required: true, index: true },
    { name: 'link', type: 'text', required: true },
    { name: 'linkKey', type: 'text', required: true, index: true },
    { name: 'title', type: 'text', required: true, maxLength: LIMITS.title },
    { name: 'titleKey', type: 'text', index: true },
    { name: 'summary', type: 'textarea', maxLength: LIMITS.summary + 10 },
    { name: 'image', type: 'text' },
    { name: 'category', type: 'text' },
    { name: 'publishedAt', type: 'date', required: true, index: true },
    { name: 'topStoryUntil', type: 'date' },
    { name: 'featured', type: 'checkbox', defaultValue: false },
    { name: 'hidden', type: 'checkbox', defaultValue: false, index: true },
    { name: 'usedBy', type: 'relationship', relationTo: 'newsStories' },
  ],
  timestamps: true,
}
