import type { GlobalConfig } from 'payload'
import { isAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { LIMITS } from '@/lib/photos/shapes'
import { NEWS_TAG } from '@/lib/news/types'

export const PHOTO_GRAPHICS_TAG = 'photo-graphics'

/** House graphics for news photos (Plan 16 §5): tags, credit presets, logo, and the fallback photo. Admins only. */
export const PhotoGraphics: GlobalConfig = {
  slug: 'photoGraphics',
  label: 'Photo graphics',
  admin: { group: 'Website', hidden: ({ user }) => (user as { role?: string } | null)?.role !== 'admin' },
  access: { read: () => true, update: isAdmin },
  hooks: { afterChange: [() => { safeRevalidateTag(PHOTO_GRAPHICS_TAG); safeRevalidateTag(NEWS_TAG) }] }, // news pages carry tags, credits and the fallback
  fields: [
    { name: 'tags', type: 'array', labels: { singular: 'Tag', plural: 'Tags' }, admin: { description: 'e.g. Breaking, Live, Update. Shown in capitals.' }, fields: [
      { type: 'row', fields: [
        { name: 'text', type: 'text', required: true, maxLength: LIMITS.tag },
        { name: 'color', type: 'select', required: true, defaultValue: 'red', options: [{ label: 'Red', value: 'red' }, { label: 'Navy', value: 'navy' }, { label: 'Gold', value: 'gold' }, { label: 'Blue', value: 'blue' }] },
      ] },
    ] },
    { name: 'credits', label: 'Credit presets', type: 'array', fields: [{ name: 'text', type: 'text', required: true, maxLength: LIMITS.credit }] },
    { name: 'logo', type: 'select', defaultValue: 'mark', options: [{ label: 'CCM mark', value: 'mark' }, { label: 'CCM horizontal logo', value: 'horizontal' }] },
    { name: 'fallbackPhoto', label: 'Fallback photo', type: 'upload', relationTo: 'media', admin: { description: 'Used when a story has no photo, or a photo can’t be read.' } },
  ],
}
