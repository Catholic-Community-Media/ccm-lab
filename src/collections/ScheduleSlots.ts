import type { CollectionConfig } from 'payload'
import { select } from 'payload/shared'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { SCHEDULE_TAG } from '@/lib/schedule/types'
import { daysRule, withBase } from '@/lib/schedule/validators'
import { DAY_OPTIONS, timeAndFlagFields } from './scheduleFields'

const expire = () => safeRevalidateTag(SCHEDULE_TAG)

export const ScheduleSlots: CollectionConfig = {
  slug: 'scheduleSlots',
  labels: { singular: 'Weekly program', plural: 'Weekly programs' },
  admin: { hidden: true, group: 'Schedule', useAsTitle: 'title', defaultColumns: ['title', 'days', 'start', 'end', 'market'], description: 'Local programs that repeat every week. They replace EWTN at those times.' },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  fields: [
    { name: 'days', type: 'select', hasMany: true, required: true, options: DAY_OPTIONS, validate: withBase(select as never, daysRule) },
    ...timeAndFlagFields,
    {
      type: 'row',
      fields: [
        { name: 'effectiveFrom', type: 'date', admin: { width: '50%', date: { pickerAppearance: 'dayOnly' }, description: 'Optional first day' } },
        { name: 'effectiveTo', type: 'date', admin: { width: '50%', date: { pickerAppearance: 'dayOnly' }, description: 'Optional last day' } },
      ],
    },
  ],
  hooks: { afterChange: [expire], afterDelete: [expire] },
}
