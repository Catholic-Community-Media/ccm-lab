import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '@/access/roles'
import { guardLayoutData } from '@/lib/blocks/pageLayoutHook'
import { safeRevalidateTag } from '@/lib/revalidate'

export const SHOW_EXTRAS_TAG = 'show-extras'

/**
 * Modules shown on a show's public page, between its description and the episode list. One doc per show, created on first save
 * in the page editor. Kept apart from Shows so the nightly episode/EWTN jobs (which rewrite Show docs) never make an open editor stale.
 * No drafts or versions (like the Footer top).
 */
export const ShowExtras: CollectionConfig = {
  slug: 'showExtras',
  labels: { singular: 'Show extras', plural: 'Show extras' },
  admin: { hidden: true },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isAdmin },
  fields: [
    { name: 'show', type: 'relationship', relationTo: 'shows', required: true, unique: true, index: true },
    { name: 'layout', type: 'json' },
  ],
  hooks: {
    beforeChange: [({ data, originalDoc, req }) => guardLayoutData(data, originalDoc, req)],
    afterChange: [({ doc }) => { safeRevalidateTag(SHOW_EXTRAS_TAG); safeRevalidateTag(`${SHOW_EXTRAS_TAG}-${typeof doc.show === 'object' ? doc.show?.id : doc.show}`) }],
    afterDelete: [({ doc }) => { safeRevalidateTag(SHOW_EXTRAS_TAG); safeRevalidateTag(`${SHOW_EXTRAS_TAG}-${typeof doc.show === 'object' ? doc.show?.id : doc.show}`) }],
  },
}
