import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/roles'

const ro = { readOnly: true }

export const Episodes: CollectionConfig = {
  slug: 'episodes',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'show', 'publishedAt'], description: 'Imported automatically from each show’s feed every 30 minutes.' },
  access: { read: () => true, create: isAdmin, update: isAdmin, delete: isAdmin },
  defaultSort: '-publishedAt',
  indexes: [{ fields: ['show', 'guid'], unique: true }],
  fields: [
    { name: 'show', type: 'relationship', relationTo: 'shows', required: true, index: true, admin: ro },
    { name: 'guid', type: 'text', required: true, admin: ro },
    { name: 'title', type: 'text', required: true, admin: ro },
    { name: 'publishedAt', type: 'date', required: true, index: true, admin: ro },
    { name: 'audioUrl', type: 'text', admin: ro },
    { name: 'durationSec', type: 'number', admin: ro },
    { name: 'videoId', type: 'text', admin: ro },
    { name: 'lightcastItemId', type: 'text', admin: ro },
    { name: 'artworkUrl', type: 'text', admin: ro },
    { name: 'summary', type: 'textarea', admin: ro },
    { name: 'link', type: 'text', admin: ro },
  ],
}
