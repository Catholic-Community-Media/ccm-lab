import type { CollectionConfig } from 'payload'
import { versionMedia } from '@/lib/media/version'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Photo or file', plural: 'Photos & files' },
  access: {
    read: () => true,
  },
  // Addresses carry the last save (?v=…) so a replaced photo is never stuck in a cache.
  hooks: { afterRead: [({ doc }) => versionMedia(doc)] },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    imageSizes: [
      { name: 'banner', width: 1920, height: 442, position: 'centre' },
      { name: 'card', width: 640, height: 360, position: 'centre' },
      { name: 'thumb', width: 256, height: 256, position: 'centre' },
    ],
    focalPoint: true,
    // Public photos can be cached: a day in browsers, a week at a CDN (cost report 2026-11-23). Event submission files
    // (eventFiles) are private and keep Payload's default (no cache header).
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400')
      return headers
    },
  },
}
