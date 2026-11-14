import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { STAFF_TAG } from '@/lib/staff/directory'

export const StaffPage: GlobalConfig = {
  slug: 'staffPage',
  label: 'Staff page',
  admin: { group: 'Staff' },
  access: { read: () => true, update: isEditorOrAdmin },
  fields: [{ name: 'heading', type: 'text', required: true, defaultValue: 'Our Staff', admin: { description: 'The title at the top of /staff' } }],
  hooks: { afterChange: [() => { safeRevalidateTag(STAFF_TAG) }] },
}
