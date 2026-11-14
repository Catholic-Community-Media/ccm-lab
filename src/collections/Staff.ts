import type { CollectionConfig, Where } from 'payload'
import { hasRole, isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { STAFF_TAG } from '@/lib/staff/directory'

export const Staff: CollectionConfig = {
  slug: 'staff',
  labels: { singular: 'Staff member', plural: 'Staff' },
  orderable: true,
  admin: {
    useAsTitle: 'name', group: 'Staff', defaultColumns: ['name', 'title', 'section', 'visible'],
    description: 'People on the Our Staff page (/staff). Drag to set the order they appear in within their section. Leave any field blank to leave it off.',
  },
  access: {
    // Anonymous visitors (and non-editor roles) only see people shown on the site.
    read: ({ req }) => (hasRole(req.user as { role?: string } | null, 'admin', 'editor') ? true : ({ visible: { equals: true } } as Where)),
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    { name: 'name', type: 'text', required: true, admin: { description: 'e.g. Rev. Fr. Christopher J. Decker' } },
    { name: 'title', type: 'text', admin: { description: 'e.g. Director of Mission' } },
    { name: 'section', type: 'relationship', relationTo: 'staffSections', required: true },
    { name: 'photo', type: 'upload', relationTo: 'media', admin: { description: 'A square head-and-shoulders photo works best.' } },
    { name: 'phone', type: 'text', admin: { description: 'e.g. 225.448.3754' } },
    { name: 'email', type: 'email' },
    { name: 'visible', label: 'Show on site', type: 'checkbox', defaultValue: true },
  ],
  hooks: {
    afterChange: [() => { safeRevalidateTag(STAFF_TAG) }],
    afterDelete: [() => { safeRevalidateTag(STAFF_TAG) }],
  },
}
