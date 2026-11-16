import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { aliasesField } from '@/lib/site/pathFields'
import { LINK_STATES } from '@/lib/site/states'

const revalidate = () => {
  safeRevalidateTag('site-menu')
  safeRevalidateTag('aliases')
}

export const SystemPages: CollectionConfig = {
  slug: 'systemPages',
  admin: {
    components: { views: { list: { Component: '/components/admin/nav/RawListGate#RawListGate' } } },
    useAsTitle: 'menuLabel', group: 'Site', defaultColumns: ['menuLabel', 'route', 'state'],
    description: 'Pages served by the website code. They can be moved and renamed in menus but not deleted.',
  },
  access: { read: () => true, create: () => false, update: isEditorOrAdmin, delete: () => false },
  fields: [
    { name: 'route', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true, description: 'e.g. /shows/wake-up' } },
    { name: 'qr', type: 'ui', admin: { components: { Field: '/components/admin/QrField#QrField' } } },
    { name: 'source', type: 'select', options: ['fixed', 'show'], defaultValue: 'fixed', admin: { readOnly: true } },
    { name: 'show', type: 'relationship', relationTo: 'shows', admin: { readOnly: true, condition: (_, s) => s?.source === 'show' } },
    { name: 'menuLabel', type: 'text', required: true },
    { name: 'state', type: 'select', required: true, defaultValue: 'hidden', options: LINK_STATES },
    { name: 'searchDescription', type: 'textarea', maxLength: 160 },
    { name: 'tabTitle', type: 'text' },
    aliasesField('systemPages'),
  ],
  hooks: { afterChange: [revalidate], afterDelete: [revalidate] },
}
