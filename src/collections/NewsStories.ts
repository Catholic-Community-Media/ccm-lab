import { APIError, type Block, type CollectionConfig } from 'payload'
import { BlocksFeature, FixedToolbarFeature, TextStateFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { HIGHLIGHTS } from '@/styles/richColors'
import { LIMITS as PHOTO_LIMITS } from '@/lib/photos/shapes'
import { safeRevalidateTag } from '@/lib/revalidate'
import { uniqueStorySlug } from '@/lib/news/slug'
import { allowedStoryStatus, isNewsWriter, publisherField, storyRead, storyUpdate } from '@/lib/news/storyAccess'
import { defaultReflectionTitle, ymdOfStored } from '@/lib/news/reflection'
import { photoShapesOnChange } from '@/lib/photos/onChange'
import { LIMITS, NEWS_TAG, STORY_STATUSES, type StoryStatus } from '@/lib/news/types'

type Sib = { siblingData: Record<string, unknown> }
const isReflection = (d: Record<string, unknown> | undefined) => d?.type === 'reflection'

const revalidate = () => safeRevalidateTag(NEWS_TAG)

/** A photo inside a story, cropped Wide or Square (Plan 16 §9). Its image comes from /api/news-image/<story>/inline-<block id>. */
const storyPhotoBlock: Block = {
  slug: 'storyPhoto', labels: { singular: 'Story photo', plural: 'Story photos' },
  fields: [
    { name: 'photo', type: 'upload', relationTo: 'media', required: true },
    { name: 'shape', type: 'select', required: true, defaultValue: 'wide', options: [{ label: 'Wide', value: 'wide' }, { label: 'Square', value: 'square' }] },
    { name: 'crop', type: 'json', admin: { components: { Field: '/components/admin/news/StoryPhotoCropField#StoryPhotoCropField' } } },
    { name: 'caption', type: 'text', maxLength: PHOTO_LIMITS.caption },
    { name: 'credit', type: 'text', maxLength: PHOTO_LIMITS.credit, admin: { description: 'e.g. Courtesy CNS Photo' } },
  ],
}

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
      const type = data.type ?? originalDoc?.type
      if (type === 'reflection') {
        const ymd = ymdOfStored((data.reflectionDate ?? originalDoc?.reflectionDate) as string | undefined)
        if (ymd) {
          if (!String(data.headline ?? originalDoc?.headline ?? '').trim()) data.headline = defaultReflectionTitle(ymd)
          // Internal only (the public address is /reflections/<ymd>); numbered if two drafts share a day.
          const base = `reflection-${ymd}`
          const cur = String(originalDoc?.slug ?? '')
          if (cur !== base && !cur.startsWith(`${base}-`)) data.slug = await uniqueStorySlug(base, req, originalDoc?.id)
          if ((data.status ?? originalDoc?.status) === 'published') {
            const day = { greater_than_equal: `${ymd}T00:00:00.000Z`, less_than_equal: `${ymd}T23:59:59.999Z` }
            const clash = await req.payload.count({ collection: 'newsStories', overrideAccess: true, req, where: { and: [
              { type: { equals: 'reflection' } }, { status: { equals: 'published' } }, { reflectionDate: day }, ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
            ] } })
            if (clash.totalDocs) throw new APIError('There’s already a published reflection for that day.', 400, null, true)
          }
        }
      }
      // Every published story has a publish time (cards and lists sort by it); scheduling sets it ahead.
      if ((data.status ?? originalDoc?.status) === 'published' && !(data.publishAt ?? originalDoc?.publishAt)) data.publishAt = new Date().toISOString()
      if (!data.slug && !originalDoc?.slug) data.slug = await uniqueStorySlug(String(data.headline ?? originalDoc?.headline ?? ''), req, originalDoc?.id)
      return data
    },
    // Plan 16: a changed photo starts from the last story that used it, else drops the old crops.
    async ({ data, originalDoc, req }) => photoShapesOnChange({ data, originalDoc, findPrevious: async (mediaId) => {
      const r = await req.payload.find({ collection: 'newsStories', overrideAccess: true, req, depth: 0, limit: 1, sort: '-updatedAt', where: { and: [
        { image: { equals: mediaId } }, { photoShapes: { exists: true } }, ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
      ] } })
      return (r.docs[0] as { photoShapes?: unknown } | undefined)?.photoShapes ?? null
    } }),
    ],
    afterChange: [revalidate],
    afterDelete: [revalidate],
  },
  fields: [
    { name: 'headline', type: 'text', maxLength: LIMITS.title, admin: { description: 'Reflections: leave empty for “Gospel Reflection for <date>”.' },
      validate: (v: unknown, { siblingData }: Sib) => isReflection(siblingData) || !!String(v ?? '').trim() || 'Add a headline.' },
    { name: 'type', type: 'select', required: true, defaultValue: 'news', options: [{ label: 'News', value: 'news' }, { label: 'Gospel reflection', value: 'reflection' }], admin: { position: 'sidebar' } },
    { name: 'reflectionDate', label: 'Reflection for', type: 'date', index: true, admin: { condition: (d) => d.type === 'reflection', date: { pickerAppearance: 'dayOnly' } },
      validate: (v: unknown, { siblingData }: Sib) => !isReflection(siblingData) || !!v || 'Choose the day this reflection is for.' },
    { name: 'citation', label: 'Gospel citation', type: 'text', maxLength: 80, admin: { condition: (d) => d.type === 'reflection', description: 'e.g. Matthew 5:1–12. Only the citation — no Scripture text.' },
      validate: (v: unknown, { siblingData }: Sib) => !isReflection(siblingData) || !!String(v ?? '').trim() || 'Add the Gospel citation.' },
    { name: 'summary', type: 'textarea', maxLength: LIMITS.summary, admin: { description: 'One or two sentences for cards and sharing. Reflections: optional (the start of the reflection is used).' },
      validate: (v: unknown, { siblingData }: Sib) => isReflection(siblingData) || !!String(v ?? '').trim() || 'Add a summary.' },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'photoShapes', label: 'Photo shapes', type: 'json', admin: { components: { Field: '/components/admin/news/PhotoSuiteField#PhotoSuiteField' } } },
    { name: 'byline', type: 'text', admin: { description: 'Shown as “By …”. Empty uses the author’s name.' } },
    // A document-style writing space: a fixed formatting toolbar above a bordered page (styles: components/admin/news/story-body.css).
    // Plan 16: Story photo blocks replace plain uploads (photos come out cropped by /api/news-image); brand highlights only.
    { name: 'body', label: 'Story', type: 'richText', editor: lexicalEditor({ features: ({ defaultFeatures }) => [
      ...defaultFeatures.filter((f) => f.key !== 'upload'),
      FixedToolbarFeature(),
      TextStateFeature({ state: { highlight: Object.fromEntries(HIGHLIGHTS.map((h) => [h.name, { label: `${h.label} highlight`, css: { 'background-color': `light-dark(${h.light.fill}, ${h.dark.fill})`, color: h.light.ink } }])) } }),
      BlocksFeature({ blocks: [storyPhotoBlock] }),
    ] }),
      admin: { className: 'news-body', description: 'Write the story here. Use the toolbar for headings, bold, lists and links.' } },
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
