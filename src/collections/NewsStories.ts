import { APIError, type CollectionConfig } from 'payload'
import { safeRevalidateTag } from '@/lib/revalidate'
import { uniqueStorySlug } from '@/lib/news/slug'
import { allowedStoryStatus, isNewsWriter, publisherField, storyRead, storyUpdate } from '@/lib/news/storyAccess'
import { LIMITS, NEWS_TAG, STORY_STATUSES, type StoryStatus } from '@/lib/news/types'

const revalidate = () => safeRevalidateTag(NEWS_TAG)

export const NewsStories: CollectionConfig = {
  slug: 'newsStories',
  labels: { singular: 'News story', plural: 'News stories' },
  admin: { group: 'News', useAsTitle: 'headline', defaultColumns: ['headline', 'status', 'author', 'publishAt', 'updatedAt'] },
  access: { read: storyRead, create: isNewsWriter, update: storyUpdate, delete: storyUpdate },
  hooks: {
    beforeChange: [async ({ data, originalDoc, operation, req }) => {
      const role = (req.user as { role?: string } | null)?.role
      // author is set once, by the hook, never from the request.
      if (operation === 'create') data.author = req.user?.id ?? data.author ?? null
      else delete data.author
      if (data.status && data.status !== originalDoc?.status && req.user && !allowedStoryStatus(role, data.status as StoryStatus)) {
        throw new APIError('Only editors and admins can publish.', 403, null, true)
      }
      // Every published story has a publish time (cards and lists sort by it); scheduling sets it ahead.
      if ((data.status ?? originalDoc?.status) === 'published' && !(data.publishAt ?? originalDoc?.publishAt)) data.publishAt = new Date().toISOString()
      if (!data.slug && !originalDoc?.slug) data.slug = await uniqueStorySlug(String(data.headline ?? originalDoc?.headline ?? ''), req, originalDoc?.id)
      return data
    }],
    afterChange: [revalidate],
    afterDelete: [revalidate],
  },
  fields: [
    { name: 'headline', type: 'text', required: true, maxLength: LIMITS.title },
    { name: 'summary', type: 'textarea', required: true, maxLength: LIMITS.summary, admin: { description: 'One or two sentences for cards and sharing.' } },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'byline', type: 'text', admin: { description: 'Shown as “By …”. Empty uses the author’s name.' } },
    { name: 'body', type: 'richText' },
    { type: 'row', fields: [
      { name: 'status', type: 'select', required: true, defaultValue: 'draft', index: true, options: STORY_STATUSES.map((s) => ({ ...s })), admin: { width: '50%', description: 'Contributors mark a story Ready; an editor publishes it.' } },
      { name: 'publishAt', type: 'date', index: true, access: { update: publisherField, create: publisherField }, admin: { width: '50%', date: { pickerAppearance: 'dayAndTime' }, description: 'Optional: goes live at this time.' } },
    ] },
    { name: 'forAir', type: 'checkbox', label: 'For air (Wake Up!)', defaultValue: false },
    { name: 'topStoryUntil', type: 'date', label: 'Top story until', access: { create: publisherField, update: publisherField }, admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'featured', type: 'checkbox', access: { create: publisherField, update: publisherField }, admin: { position: 'sidebar' } },
    { name: 'basedOn', type: 'relationship', relationTo: 'wireItems', admin: { position: 'sidebar', readOnly: true, condition: (d) => !!d.basedOn } },
    { name: 'author', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar', readOnly: true } },
    { name: 'slug', type: 'text', unique: true, index: true, admin: { position: 'sidebar', description: 'The web address: /news/<this>. Made from the headline; stays the same if you rename.' } },
  ],
  timestamps: true,
}
