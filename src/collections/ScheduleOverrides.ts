import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { SCHEDULE_TAG } from '@/lib/schedule/types'
import { timeAndFlagFields } from './ScheduleSlots'

const expire = () => safeRevalidateTag(SCHEDULE_TAG)

export const ScheduleOverrides: CollectionConfig = {
  slug: 'scheduleOverrides',
  labels: { singular: 'One-off change', plural: 'One-off changes' },
  admin: { group: 'Schedule', useAsTitle: 'title', defaultColumns: ['date', 'title', 'start', 'end', 'market'], description: 'A program on one day only (special, game, Mass). Beats weekly slots and EWTN.' },
  defaultSort: '-date',
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  fields: [
    { name: 'date', type: 'date', required: true, index: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
    ...timeAndFlagFields,
    { name: 'prefillFromUrl', type: 'ui', admin: { components: { Field: '/components/admin/OverridePrefill#OverridePrefill' } } },
    { name: 'note', type: 'textarea', admin: { description: 'Staff only' }, access: { read: ({ req }) => !!req.user } },
  ],
  hooks: { afterChange: [expire], afterDelete: [expire] },
}
