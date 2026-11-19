import type { CollectionConfig } from 'payload'
import { isAdmin, isLoggedIn } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { LIMITS, NEWS_TAG } from '@/lib/news/types'

const list = (description: string) => ({ description: `${description} Comma-separated; leave empty for none.` })
const ro = { readOnly: true }

export const NewsFeeds: CollectionConfig = {
  slug: 'newsFeeds',
  labels: { singular: 'News feed', plural: 'News feeds' },
  admin: { group: 'News', useAsTitle: 'name', defaultColumns: ['name', 'section', 'enabled', 'lastSuccessAt', 'lastError'] },
  // Logged-in staff read feeds so the Wire can name its sources.
  access: { read: isLoggedIn, create: isAdmin, update: isAdmin, delete: isAdmin },
  hooks: {
    afterChange: [() => safeRevalidateTag(NEWS_TAG)],
    // A feed's stories go with it (wire items can't exist without their feed).
    beforeDelete: [async ({ req, id }) => { await req.payload.delete({ collection: 'wireItems', where: { feed: { equals: id } }, overrideAccess: true, req }) }],
    afterDelete: [() => safeRevalidateTag(NEWS_TAG)],
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: LIMITS.name, admin: { description: 'Shown on every story card as the source.' } },
    { name: 'url', label: 'Feed address (RSS or Atom)', type: 'text', required: true, unique: true,
      validate: (v: unknown) => (typeof v === 'string' && /^https:\/\/\S+$/.test(v.trim())) || 'Must start with https://' },
    { name: 'section', type: 'relationship', relationTo: 'newsSections', required: true },
    { name: 'enabled', type: 'checkbox', defaultValue: true },
    { name: 'includeCategories', type: 'text', admin: list('Only take stories in these categories.') },
    { name: 'excludeCategories', type: 'text', admin: list('Skip stories in these categories.') },
    { name: 'includeKeywords', type: 'text', admin: list('Only take stories mentioning one of these words.') },
    { name: 'excludeKeywords', type: 'text', admin: list('Skip stories mentioning these words.') },
    { name: 'fallbackImage', type: 'upload', relationTo: 'media', admin: { description: 'Used when a story has no picture.' } },
    { type: 'collapsible', label: 'Status', admin: { initCollapsed: false }, fields: [
      { name: 'lastCheckedAt', type: 'date', admin: { ...ro, date: { pickerAppearance: 'dayAndTime' } } },
      { name: 'lastSuccessAt', type: 'date', admin: { ...ro, date: { pickerAppearance: 'dayAndTime' } } },
      { name: 'lastError', type: 'text', admin: ro },
      { name: 'lastCount', label: 'New stories last time', type: 'number', admin: ro },
      { name: 'etag', type: 'text', admin: { ...ro, hidden: true } },
      { name: 'lastModified', type: 'text', admin: { ...ro, hidden: true } },
    ] },
  ],
  timestamps: true,
}
