import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { SHOWS_TAG } from '@/lib/episodes/types'
import { slugify } from '@/lib/shows/stubs'

export const Networks: CollectionConfig = {
  slug: 'networks',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'attributionName'],
    description: 'Who produces a national program (EWTN, Ave Maria Radio, …). Pick one on the show; Deleting a network leaves its shows on Another provider with no provider; pick a new one on each show.',
  },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true, admin: { description: 'e.g. Ave Maria Radio' } },
    {
      name: 'slug', type: 'text', required: true, unique: true, index: true,
      validate: (v: unknown) => (/^[a-z0-9-]+$/.test(String(v ?? '')) ? true : 'Lowercase letters, numbers and hyphens only'),
      admin: { description: 'Filled in from the name if left blank' },
    },
    { name: 'attributionName', type: 'text', admin: { description: 'Used in “A … program” instead of the name, e.g. EWTN Global Catholic Radio' } },
    {
      name: 'website', type: 'text',
      validate: (v: unknown) => (!v || /^https:\/\/\S+$/.test(String(v)) ? true : 'Must be empty or an https:// URL'),
      admin: { description: 'Fallback “More from …” link for shows without their own link' },
    },
  ],
  hooks: {
    beforeValidate: [({ data, operation }) => {
      if (operation === 'create' && data && !String(data.slug ?? '').trim() && data.name) return { ...data, slug: slugify(String(data.name)) }
      return data
    }],
    afterChange: [() => { safeRevalidateTag(SHOWS_TAG) }],
    afterDelete: [() => { safeRevalidateTag(SHOWS_TAG) }],
  },
}
