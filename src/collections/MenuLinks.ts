import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { LINK_STATES } from '@/lib/site/states'

const revalidate = () => safeRevalidateTag('site-menu')

export const MenuLinks: CollectionConfig = {
  slug: 'menuLinks',
  admin: { components: { views: { list: { Component: '/components/admin/nav/RawListGate#RawListGate' } } }, useAsTitle: 'label', group: 'Site', defaultColumns: ['label', 'href', 'state'] },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  fields: [
    { name: 'label', type: 'text', required: true },
    {
      name: 'href', type: 'text', required: true,
      validate: (v: unknown) =>
        /^(\/(?!\/)\S*|https:\/\/\S+|mailto:\S+|tel:\S+)$/.test(String(v ?? '')) ? true : 'Start with / (a page on this site), https://, mailto: or tel:',
    },
    { name: 'state', type: 'select', required: true, defaultValue: 'inMenu', options: LINK_STATES },
    { name: 'newTab', type: 'checkbox', defaultValue: true, label: 'Open in a new tab', admin: { description: 'For links to other websites' } },
  ],
  hooks: { afterChange: [revalidate], afterDelete: [revalidate] },
}
