import { APIError, type CollectionConfig } from 'payload'
import { isAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { isValidUrlSegment } from '@/lib/site/paths'
import { LIMITS, NEWS_TAG } from '@/lib/news/types'

const revalidate = () => safeRevalidateTag(NEWS_TAG)

export const NewsSections: CollectionConfig = {
  slug: 'newsSections',
  labels: { singular: 'News section', plural: 'News sections' },
  admin: { group: 'News', useAsTitle: 'name', defaultColumns: ['name', 'slug', 'order'] },
  defaultSort: 'order',
  access: { read: () => true, create: isAdmin, update: isAdmin, delete: isAdmin },
  hooks: {
    beforeChange: [async ({ data, originalDoc, req }) => {
      const slug = String(data.slug ?? originalDoc?.slug ?? '')
      if (slug && slug !== originalDoc?.slug) {
        const clash = await req.payload.count({ collection: 'newsStories', overrideAccess: true, req, where: { slug: { equals: slug } } })
        if (clash.totalDocs) throw new APIError('A news story already uses that address. Choose another.', 400, null, true)
      }
      return data
    }],
    beforeDelete: [async ({ req, id }) => {
      const d = await req.payload.findByID({ collection: 'newsSections', id, depth: 0, overrideAccess: true, req })
      if ((d as { fixed?: boolean }).fixed) throw new APIError('“From CCM” can’t be deleted (CCM stories live there). Rename it instead.', 400, null, true)
      const feeds = await req.payload.count({ collection: 'newsFeeds', overrideAccess: true, req, where: { section: { equals: id } } })
      if (feeds.totalDocs) throw new APIError(`Move the ${feeds.totalDocs} feed${feeds.totalDocs === 1 ? '' : 's'} in this section to another section first.`, 400, null, true)
      await req.payload.delete({ collection: 'wireItems', where: { section: { equals: id } }, overrideAccess: true, req })
    }],
    afterChange: [revalidate],
    afterDelete: [revalidate],
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: LIMITS.name },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { description: 'The web address: /news/<this>. Lowercase letters, numbers and dashes.' },
      validate: (v: unknown) => (typeof v === 'string' && isValidUrlSegment(v)) || 'Use lowercase letters, numbers and dashes.' },
    { name: 'order', type: 'number', defaultValue: 10, admin: { description: 'Lower numbers come first on the News page.' } },
    { name: 'fixed', type: 'checkbox', defaultValue: false, admin: { hidden: true } },
  ],
  timestamps: true,
}
