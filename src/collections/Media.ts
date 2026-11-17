import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Photo or file', plural: 'Photos & files' },
  access: {
    read: () => true,
  },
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
  },
}
