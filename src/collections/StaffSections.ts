import { APIError, type CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { STAFF_TAG } from '@/lib/staff/directory'

export const StaffSections: CollectionConfig = {
  slug: 'staffSections',
  labels: { singular: 'Staff section', plural: 'Staff sections' },
  orderable: true,
  admin: {
    useAsTitle: 'name', group: 'Staff',
    description: 'Headings on the Our Staff page (General Staff, Volunteers, …). Drag to set their order; sections with nobody shown are left off the page.',
  },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  fields: [{ name: 'name', type: 'text', required: true, unique: true }],
  hooks: {
    // People must belong to a section, so a section that still has people can't be deleted.
    beforeDelete: [async ({ req, id }) => {
      const { totalDocs } = await req.payload.count({ collection: 'staff', where: { section: { equals: id } }, overrideAccess: true, req })
      if (totalDocs > 0) throw new APIError(`Move or delete the ${totalDocs} ${totalDocs === 1 ? 'person' : 'people'} in this section first.`, 400, null, true)
    }],
    afterChange: [() => { safeRevalidateTag(STAFF_TAG) }],
    afterDelete: [() => { safeRevalidateTag(STAFF_TAG) }],
  },
}
